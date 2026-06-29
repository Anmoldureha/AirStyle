#ifndef VCAM_SHARED_MEM_H
#define VCAM_SHARED_MEM_H

#include <stdint.h>

#define VCAM_MAGIC        0x5643414D
#define VCAM_SHM_NAME     "/com.webcammasti.vcam"
#define VCAM_MAX_WIDTH    1920
#define VCAM_MAX_HEIGHT   1080

typedef struct __attribute__((packed)) {
  uint32_t magic;
  uint32_t width;
  uint32_t height;
  uint32_t frameCount;
  uint64_t timestampUs;
} VCamFrameHeader;

#define VCAM_HEADER_SIZE  sizeof(VCamFrameHeader)
#define VCAM_FRAME_SIZE(w, h)  ((w) * (h) * 4)
#define VCAM_SHM_SIZE     (VCAM_HEADER_SIZE + VCAM_FRAME_SIZE(VCAM_MAX_WIDTH, VCAM_MAX_HEIGHT))

static inline VCamFrameHeader* vcam_header(void* base) {
  return (VCamFrameHeader*)base;
}

static inline void* vcam_pixels(void* base) {
  return (uint8_t*)base + VCAM_HEADER_SIZE;
}

#endif
