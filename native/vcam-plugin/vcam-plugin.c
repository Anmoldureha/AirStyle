#include <CoreMediaIO/CMIOHardwarePlugIn.h>
#include <CoreMediaIO/CMIOHardware.h>
#include <CoreVideo/CoreVideo.h>
#include <CoreMedia/CoreMedia.h>
#include <dispatch/dispatch.h>
#include <mach/mach_time.h>
#include <sys/mman.h>
#include <fcntl.h>
#include <unistd.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>

#include "shared-mem.h"

// --- LEGACY CMIO DEFINITIONS ---
// These were removed in newer macOS SDKs but are required for the old DAL interface format

typedef UInt32 CMIODeviceEntity;
#define kCMIODeviceEntityInput 0
#define kCMIODeviceEntityOutput 1

typedef struct {
    Float64 mMinimum;
    Float64 mMaximum;
    Float64 mNominal;
} CMIOStreamFrameRateRange;

typedef struct {
    UInt32 mNumberRanges;
    CMIOStreamFrameRateRange* mRanges;
} CMIOStreamFrameRateRanges;

typedef struct {
    UInt32 mNumberFormats;
    CMVideoFormatDescriptionRef* mFormats;
} CMIOStreamFormatDescriptions;

typedef void* CMIODeviceStreamQueueRef;
typedef void (*CMIOStreamQueueAlteredProc)(CMIODeviceStreamQueueRef queue, void* buffer, void* refCon);

typedef struct {
    CVPixelBufferRef mBuffer;
    UInt64 mSequenceNumber;
    UInt64 mOutputTime;
    Float64 mOutputTimeScale;
} CMIOStreamQueuedBuffer;

#define kCMIODeviceTransportTypeBuiltIn 'bltn'

typedef struct {
    void* _reserved;
    HRESULT (*QueryInterface)(void* self, REFIID iid, void** ppv);
    ULONG (*AddRef)(void* self);
    ULONG (*Release)(void* self);
    OSStatus (*Initialize)(CMIOHardwarePlugInRef self);
    OSStatus (*Teardown)(CMIOHardwarePlugInRef self);
    OSStatus (*DeviceCount)(CMIOHardwarePlugInRef self, UInt32* outCount);
    OSStatus (*GetDeviceByIndex)(CMIOHardwarePlugInRef self, UInt32 index, CMIODeviceID* outDevice);
    OSStatus (*GetDeviceByUID)(CMIOHardwarePlugInRef self, CFStringRef uid, CMIODeviceID* outDevice);
    OSStatus (*InitializeDevice)(CMIOHardwarePlugInRef self, CMIODeviceID device);
    OSStatus (*TeardownDevice)(CMIOHardwarePlugInRef self, CMIODeviceID device);
    OSStatus (*GetDeviceEntity)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean isInput, CMIODeviceEntity* outEntity);
    OSStatus (*CopyDeviceUID)(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outUID);
    OSStatus (*CopyDeviceName)(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outName);
    OSStatus (*CopyDeviceManufacturer)(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outName);
    OSStatus (*CopyDeviceNameCompact)(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outName);
    OSStatus (*GetDeviceIsAlive)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outAlive);
    OSStatus (*GetDeviceTransportType)(CMIOHardwarePlugInRef self, CMIODeviceID device, UInt32* outType);
    OSStatus (*GetDeviceSuspend)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outSuspended);
    OSStatus (*GetDeviceIsRunning)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outRunning);
    OSStatus (*GetDeviceLatency)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean isInput, UInt32* outLatency);
    OSStatus (*GetDeviceStreamCount)(CMIOHardwarePlugInRef self, CMIODeviceID device, UInt32* outCount);
    OSStatus (*GetDeviceStreamByIndex)(CMIOHardwarePlugInRef self, CMIODeviceID device, UInt32 index, CMIOStreamID* outStream);
    OSStatus (*GetDeviceIsInputOnly)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outInputOnly);
    OSStatus (*GetDeviceInputStreamsAreMixable)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outMixable);
    OSStatus (*GetDeviceCanProcessVariableDuration)(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outCan);
    OSStatus (*CopyStreamUID)(CMIOHardwarePlugInRef self, CMIOStreamID stream, CFStringRef* outUID);
    OSStatus (*CopyStreamName)(CMIOHardwarePlugInRef self, CMIOStreamID stream, CFStringRef* outName);
    OSStatus (*GetStreamDirection)(CMIOHardwarePlugInRef self, CMIOStreamID stream, Boolean* outIsOutput);
    OSStatus (*GetStreamIsActive)(CMIOHardwarePlugInRef self, CMIOStreamID stream, Boolean* outActive);
    OSStatus (*GetStreamFrameRate)(CMIOHardwarePlugInRef self, CMIOStreamID stream, Float64* outRate);
    OSStatus (*SetStreamFrameRate)(CMIOHardwarePlugInRef self, CMIOStreamID stream, Float64 rate);
    OSStatus (*GetStreamFrameRates)(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamFrameRateRanges* outRanges);
    OSStatus (*CopyStreamFormatDescription)(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMVideoFormatDescriptionRef* outDesc);
    OSStatus (*GetStreamFormatDescriptions)(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamFormatDescriptions* outDescs);
    OSStatus (*GetStreamStillImage)(CMIOHardwarePlugInRef self, CMIOStreamID stream, Boolean* outStill);
    OSStatus (*GetStreamMinimumBufferSize)(CMIOHardwarePlugInRef self, CMIOStreamID stream, UInt32* outSize);
    OSStatus (*CopyStreamQueueAlteredProc)(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamQueueAlteredProc* outProc, void** outRefCon, CMIODeviceStreamQueueRef* outQueue);
    OSStatus (*SetStreamQueueAlteredProc)(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamQueueAlteredProc proc, void* refCon, CMIODeviceStreamQueueRef queue);
    OSStatus (*StartStream)(CMIOHardwarePlugInRef self, CMIOStreamID stream);
    OSStatus (*StopStream)(CMIOHardwarePlugInRef self, CMIOStreamID stream);
} CMIOHardwarePlugInInterface_v1;

// --- END LEGACY DEFINITIONS ---

// Forward declarations
static ULONG Plugin_AddRef(void* self);

#pragma mark - Types

typedef struct {
  CMIODeviceID   deviceID;
  CMIOStreamID   streamID;
  Boolean        valid;
} VCamDevice;

typedef struct {
  CMIOHardwarePlugInInterface_v1* api;
  UInt32                          refCount;

  VCamDevice                      device;
  int                             deviceCount;

  CFStringRef                     deviceUID;
  CFStringRef                     deviceName;
  CFStringRef                     manufacturer;

  dispatch_source_t               timer;
  dispatch_queue_t                timerQueue;

  int                             shmFd;
  void*                           shmBase;

  Boolean                         streamStarted;
  Float64                         frameRate;
  UInt32                          bufferSize;
  CMIOStreamQueueAlteredProc      queueCallback;
  void*                           queueRefCon;
  CMIODeviceStreamQueueRef        queueRef;
} VCamPlugin;

static VCamPlugin* sPlugin = NULL;

#pragma mark - Helpers

static OSStatus makeCFString(CFStringRef* out, const char* str) {
  *out = CFStringCreateWithCString(kCFAllocatorDefault, str, kCFStringEncodingUTF8);
  return *out ? kCMIOHardwareNoError : kCMIOHardwareUnspecifiedError;
}

#pragma mark - Shared Memory

static int openSharedMem() {
  int fd = shm_open(VCAM_SHM_NAME, O_RDONLY, 0644);
  if (fd < 0) return -1;

  void* base = mmap(NULL, VCAM_SHM_SIZE, PROT_READ, MAP_SHARED, fd, 0);
  if (base == MAP_FAILED) { close(fd); return -1; }

  VCamFrameHeader* hdr = vcam_header(base);
  if (hdr->magic != VCAM_MAGIC) {
    munmap(base, VCAM_SHM_SIZE);
    close(fd);
    return -1;
  }

  sPlugin->shmFd = fd;
  sPlugin->shmBase = base;
  return 0;
}

static void closeSharedMem() {
  if (sPlugin->shmBase) munmap(sPlugin->shmBase, VCAM_SHM_SIZE);
  if (sPlugin->shmFd >= 0) close(sPlugin->shmFd);
  sPlugin->shmBase = NULL;
  sPlugin->shmFd = -1;
}

static Boolean hasNewFrame(uint32_t* lastCount) {
  if (!sPlugin->shmBase) return false;
  VCamFrameHeader* hdr = vcam_header(sPlugin->shmBase);
  uint32_t cnt = hdr->frameCount;
  if (cnt != *lastCount) {
    *lastCount = cnt;
    return hdr->width > 0 && hdr->height > 0;
  }
  return false;
}

#pragma mark - Frame Delivery

static void deliverFrame() {
  if (!sPlugin->streamStarted || !sPlugin->shmBase) return;

  VCamFrameHeader* hdr = vcam_header(sPlugin->shmBase);
  uint32_t w = hdr->width;
  uint32_t h = hdr->height;
  if (w == 0 || h == 0) return;

  size_t dataSize = w * h * 4;

  CVPixelBufferRef pb = NULL;
  OSType fmt = kCVPixelFormatType_32BGRA;
  
  CVReturn cvr = CVPixelBufferCreate(
    kCFAllocatorDefault, w, h, fmt, NULL, &pb);
  if (cvr != kCVReturnSuccess) return;

  CVPixelBufferLockBaseAddress(pb, 0);
  void* baseAddr = CVPixelBufferGetBaseAddress(pb);
  size_t bytesPerRow = CVPixelBufferGetBytesPerRow(pb);

  void* srcPixels = vcam_pixels(sPlugin->shmBase);
  if (bytesPerRow == w * 4) {
    memcpy(baseAddr, srcPixels, dataSize);
  } else {
    for (uint32_t y = 0; y < h; y++) {
      memcpy((uint8_t*)baseAddr + y * bytesPerRow,
             (uint8_t*)srcPixels + y * w * 4, w * 4);
    }
  }
  CVPixelBufferUnlockBaseAddress(pb, 0);

  if (sPlugin->queueCallback && sPlugin->queueRef) {
    CMIOStreamQueuedBuffer queueBuf;
    queueBuf.mBuffer = pb;
    queueBuf.mSequenceNumber = hdr->frameCount;
    CMTime time = CMClockGetTime(CMClockGetHostTimeClock());
    queueBuf.mOutputTime = time.value;
    queueBuf.mOutputTimeScale = time.timescale;

    sPlugin->queueCallback(sPlugin->queueRef, &queueBuf, sPlugin->queueRefCon);
  }

  CVPixelBufferRelease(pb);
}

static void timerCallback() {
  static uint32_t lastCount = 0;
  if (hasNewFrame(&lastCount)) {
    deliverFrame();
  }
}

#pragma mark - IUnknown

static HRESULT Plugin_QueryInterface(void* self, REFIID iid, void** ppv) {
  if (!ppv) return E_POINTER;
  CFUUIDRef uuid = CFUUIDCreateFromUUIDBytes(kCFAllocatorDefault, *(CFUUIDBytes*)&iid);
  CFUUIDRef pluginUUID = CFUUIDGetConstantUUIDWithBytes(kCFAllocatorDefault,
    0x46, 0xEE, 0x40, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00);

  if (CFEqual(uuid, pluginUUID)) {
    *ppv = self;
    Plugin_AddRef(self);
    CFRelease(uuid);
    return S_OK;
  }
  CFRelease(uuid);
  *ppv = NULL;
  return E_NOINTERFACE;
}

static ULONG Plugin_AddRef(void* self) {
  return ++sPlugin->refCount;
}

static ULONG Plugin_Release(void* self) {
  if (sPlugin->refCount > 0) sPlugin->refCount--;
  return sPlugin->refCount;
}

#pragma mark - Plugin

static OSStatus Plugin_Initialize(CMIOHardwarePlugInRef self) {
  if (!sPlugin) return kCMIOHardwareUnspecifiedError;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_Teardown(CMIOHardwarePlugInRef self) {
  if (sPlugin->timer) {
    dispatch_source_cancel(sPlugin->timer);
    sPlugin->timer = NULL;
  }
  if (sPlugin->timerQueue) {
    sPlugin->timerQueue = NULL;
  }
  closeSharedMem();
  if (sPlugin->deviceUID) CFRelease(sPlugin->deviceUID);
  if (sPlugin->deviceName) CFRelease(sPlugin->deviceName);
  if (sPlugin->manufacturer) CFRelease(sPlugin->manufacturer);
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_InitializeDevice(CMIOHardwarePlugInRef self, CMIODeviceID device) {
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_TeardownDevice(CMIOHardwarePlugInRef self, CMIODeviceID device) {
  return kCMIOHardwareNoError;
}

#pragma mark - Device

static OSStatus Plugin_DeviceCount(CMIOHardwarePlugInRef self, UInt32* outCount) {
  *outCount = sPlugin->deviceCount;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceByIndex(CMIOHardwarePlugInRef self, UInt32 index, CMIODeviceID* outDevice) {
  if (index >= sPlugin->deviceCount) return kCMIOHardwareNoError;
  *outDevice = sPlugin->device.deviceID;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceByUID(CMIOHardwarePlugInRef self, CFStringRef uid, CMIODeviceID* outDevice) {
  if (CFStringCompare(uid, sPlugin->deviceUID, 0) == kCFCompareEqualTo) {
    *outDevice = sPlugin->device.deviceID;
    return kCMIOHardwareNoError;
  }
  *outDevice = 0;
  return kCMIOHardwareUnspecifiedError;
}

static OSStatus Plugin_GetDeviceEntity(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean isInput, CMIODeviceEntity* outEntity) {
  *outEntity = isInput ? kCMIODeviceEntityInput : kCMIODeviceEntityOutput;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_CopyDeviceUID(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outUID) {
  *outUID = sPlugin->deviceUID;
  CFRetain(*outUID);
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_CopyDeviceName(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outName) {
  *outName = sPlugin->deviceName;
  CFRetain(*outName);
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_CopyDeviceManufacturer(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outName) {
  *outName = sPlugin->manufacturer;
  CFRetain(*outName);
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_CopyDeviceNameCompact(CMIOHardwarePlugInRef self, CMIODeviceID device, CFStringRef* outName) {
  return Plugin_CopyDeviceName(self, device, outName);
}

static OSStatus Plugin_GetDeviceIsAlive(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outAlive) {
  *outAlive = true;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceTransportType(CMIOHardwarePlugInRef self, CMIODeviceID device, UInt32* outType) {
  *outType = kCMIODeviceTransportTypeBuiltIn;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceSuspend(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outSuspended) {
  *outSuspended = false;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceIsRunning(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outRunning) {
  *outRunning = sPlugin->streamStarted;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceLatency(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean isInput, UInt32* outLatency) {
  *outLatency = 0;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceStreamCount(CMIOHardwarePlugInRef self, CMIODeviceID device, UInt32* outCount) {
  *outCount = 1;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceStreamByIndex(CMIOHardwarePlugInRef self, CMIODeviceID device, UInt32 index, CMIOStreamID* outStream) {
  if (index > 0) return kCMIOHardwareNoError;
  *outStream = sPlugin->device.streamID;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceIsInputOnly(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outInputOnly) {
  *outInputOnly = true;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceInputStreamsAreMixable(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outMixable) {
  *outMixable = false;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetDeviceCanProcessVariableDuration(CMIOHardwarePlugInRef self, CMIODeviceID device, Boolean* outCan) {
  *outCan = false;
  return kCMIOHardwareNoError;
}

#pragma mark - Stream

static OSStatus Plugin_CopyStreamUID(CMIOHardwarePlugInRef self, CMIOStreamID stream, CFStringRef* outUID) {
  return Plugin_CopyDeviceUID(self, 0, outUID);
}

static OSStatus Plugin_CopyStreamName(CMIOHardwarePlugInRef self, CMIOStreamID stream, CFStringRef* outName) {
  CFStringRef name = CFSTR("Webcam Masti Stream");
  *outName = name;
  CFRetain(*outName);
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetStreamDirection(CMIOHardwarePlugInRef self, CMIOStreamID stream, Boolean* outIsOutput) {
  *outIsOutput = true;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetStreamIsActive(CMIOHardwarePlugInRef self, CMIOStreamID stream, Boolean* outActive) {
  *outActive = sPlugin->streamStarted;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetStreamFrameRate(CMIOHardwarePlugInRef self, CMIOStreamID stream, Float64* outRate) {
  *outRate = sPlugin->frameRate;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_SetStreamFrameRate(CMIOHardwarePlugInRef self, CMIOStreamID stream, Float64 rate) {
  sPlugin->frameRate = rate;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetStreamFrameRates(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamFrameRateRanges* outRanges) {
  static CMIOStreamFrameRateRange range = { 1.0 / 60.0, 60.0, 0.0 };
  outRanges->mNumberRanges = 1;
  outRanges->mRanges = &range;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_CopyStreamFormatDescription(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMVideoFormatDescriptionRef* outDesc) {
  uint32_t w = 640, h = 480;
  if (sPlugin->shmBase) {
    VCamFrameHeader* hdr = vcam_header(sPlugin->shmBase);
    if (hdr->width > 0 && hdr->height > 0) {
      w = hdr->width;
      h = hdr->height;
    }
  }

  CMVideoFormatDescriptionCreate(
    kCFAllocatorDefault,
    kCVPixelFormatType_32BGRA,
    w, h,
    NULL,
    outDesc);

  return *outDesc ? kCMIOHardwareNoError : kCMIOHardwareUnspecifiedError;
}

static OSStatus Plugin_GetStreamFormatDescriptions(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamFormatDescriptions* outDescs) {
  static CMVideoFormatDescriptionRef fmtDesc = NULL;
  if (!fmtDesc) {
    CMVideoFormatDescriptionCreate(
      kCFAllocatorDefault, kCVPixelFormatType_32BGRA,
      640, 480, NULL, &fmtDesc);
  }
  outDescs->mNumberFormats = 1;
  outDescs->mFormats = &fmtDesc;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetStreamStillImage(CMIOHardwarePlugInRef self, CMIOStreamID stream, Boolean* outStill) {
  *outStill = false;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_GetStreamMinimumBufferSize(CMIOHardwarePlugInRef self, CMIOStreamID stream, UInt32* outSize) {
  *outSize = sPlugin->bufferSize;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_CopyStreamQueueAlteredProc(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamQueueAlteredProc* outProc, void** outRefCon, CMIODeviceStreamQueueRef* outQueue) {
  if (outProc) *outProc = sPlugin->queueCallback;
  if (outRefCon) *outRefCon = sPlugin->queueRefCon;
  if (outQueue) *outQueue = sPlugin->queueRef;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_SetStreamQueueAlteredProc(CMIOHardwarePlugInRef self, CMIOStreamID stream, CMIOStreamQueueAlteredProc proc, void* refCon, CMIODeviceStreamQueueRef queue) {
  sPlugin->queueCallback = proc;
  sPlugin->queueRefCon = refCon;
  sPlugin->queueRef = queue;
  return kCMIOHardwareNoError;
}

static OSStatus Plugin_StartStream(CMIOHardwarePlugInRef self, CMIOStreamID stream) {
  if (sPlugin->streamStarted) return kCMIOHardwareNoError;

  if (openSharedMem() != 0) return kCMIOHardwareUnspecifiedError;

  sPlugin->streamStarted = true;

  if (!sPlugin->timer) {
    sPlugin->timerQueue = dispatch_queue_create("com.webcammasti.vcam.timer", DISPATCH_QUEUE_SERIAL);
    sPlugin->timer = dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER, 0, 0, sPlugin->timerQueue);
    dispatch_source_set_timer(sPlugin->timer,
      dispatch_time(DISPATCH_TIME_NOW, 0),
      NSEC_PER_SEC / 30,
      NSEC_PER_SEC / 60);
    dispatch_source_set_event_handler(sPlugin->timer, ^{ timerCallback(); });
    dispatch_resume(sPlugin->timer);
  }

  return kCMIOHardwareNoError;
}

static OSStatus Plugin_StopStream(CMIOHardwarePlugInRef self, CMIOStreamID stream) {
  if (!sPlugin->streamStarted) return kCMIOHardwareNoError;

  sPlugin->streamStarted = false;

  if (sPlugin->timer) {
    dispatch_source_cancel(sPlugin->timer);
    sPlugin->timer = NULL;
  }
  if (sPlugin->timerQueue) {
    sPlugin->timerQueue = NULL;
  }

  closeSharedMem();
  return kCMIOHardwareNoError;
}

#pragma mark - VTable

static CMIOHardwarePlugInInterface_v1 gInterface = {
  .QueryInterface                    = Plugin_QueryInterface,
  .AddRef                            = Plugin_AddRef,
  .Release                           = Plugin_Release,
  .Initialize                        = Plugin_Initialize,
  .Teardown                          = Plugin_Teardown,
  .DeviceCount                       = Plugin_DeviceCount,
  .GetDeviceByIndex                  = Plugin_GetDeviceByIndex,
  .GetDeviceByUID                    = Plugin_GetDeviceByUID,
  .InitializeDevice                  = Plugin_InitializeDevice,
  .TeardownDevice                    = Plugin_TeardownDevice,
  .GetDeviceEntity                   = Plugin_GetDeviceEntity,
  .CopyDeviceUID                     = Plugin_CopyDeviceUID,
  .CopyDeviceName                    = Plugin_CopyDeviceName,
  .CopyDeviceManufacturer            = Plugin_CopyDeviceManufacturer,
  .CopyDeviceNameCompact             = Plugin_CopyDeviceNameCompact,
  .GetDeviceIsAlive                  = Plugin_GetDeviceIsAlive,
  .GetDeviceTransportType            = Plugin_GetDeviceTransportType,
  .GetDeviceSuspend                  = Plugin_GetDeviceSuspend,
  .GetDeviceIsRunning                = Plugin_GetDeviceIsRunning,
  .GetDeviceLatency                  = Plugin_GetDeviceLatency,
  .GetDeviceStreamCount              = Plugin_GetDeviceStreamCount,
  .GetDeviceStreamByIndex            = Plugin_GetDeviceStreamByIndex,
  .GetDeviceIsInputOnly              = Plugin_GetDeviceIsInputOnly,
  .GetDeviceInputStreamsAreMixable   = Plugin_GetDeviceInputStreamsAreMixable,
  .GetDeviceCanProcessVariableDuration = Plugin_GetDeviceCanProcessVariableDuration,
  .CopyStreamUID                     = Plugin_CopyStreamUID,
  .CopyStreamName                    = Plugin_CopyStreamName,
  .GetStreamDirection                = Plugin_GetStreamDirection,
  .GetStreamIsActive                 = Plugin_GetStreamIsActive,
  .GetStreamFrameRate                = Plugin_GetStreamFrameRate,
  .SetStreamFrameRate                = Plugin_SetStreamFrameRate,
  .GetStreamFrameRates               = Plugin_GetStreamFrameRates,
  .CopyStreamFormatDescription       = Plugin_CopyStreamFormatDescription,
  .GetStreamFormatDescriptions       = Plugin_GetStreamFormatDescriptions,
  .GetStreamStillImage               = Plugin_GetStreamStillImage,
  .GetStreamMinimumBufferSize        = Plugin_GetStreamMinimumBufferSize,
  .CopyStreamQueueAlteredProc        = Plugin_CopyStreamQueueAlteredProc,
  .SetStreamQueueAlteredProc         = Plugin_SetStreamQueueAlteredProc,
  .StartStream                       = Plugin_StartStream,
  .StopStream                        = Plugin_StopStream,
};

#pragma mark - Entry Point

static VCamPlugin gPlugin = { .api = &gInterface, .refCount = 1 };

void* CMIOHardwarePlugInCreate(CFAllocatorRef allocator, CFUUIDRef typeUUID) {
  sPlugin = &gPlugin;

  sPlugin->deviceCount = 1;
  sPlugin->device.deviceID = 0x5643414D;
  sPlugin->device.streamID = 0x56435354;
  sPlugin->device.valid = true;
  sPlugin->frameRate = 30.0;
  sPlugin->bufferSize = 1024 * 1024 * 4;
  sPlugin->shmFd = -1;

  makeCFString(&sPlugin->deviceUID, "com.webcammasti.vcam-device");
  makeCFString(&sPlugin->deviceName, "Webcam Masti Virtual Camera");
  makeCFString(&sPlugin->manufacturer, "Webcam Masti");

  return &gPlugin;
}
