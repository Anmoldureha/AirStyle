#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <stdbool.h>
#include <signal.h>

#include "../vcam-plugin/shared-mem.h"

int shm_fd = -1;
void *shm_base = NULL;

void cleanup(int sig) {
    if (shm_base) {
        munmap(shm_base, VCAM_SHM_SIZE);
        shm_base = NULL;
    }
    if (shm_fd >= 0) {
        close(shm_fd);
        shm_fd = -1;
    }
    shm_unlink(VCAM_SHM_NAME);
    if (sig != 0) {
        exit(0);
    }
}

uint64_t current_timestamp_us() {
    struct timeval tv;
    gettimeofday(&tv, NULL);
    return (uint64_t)tv.tv_sec * 1000000 + (uint64_t)tv.tv_usec;
}

int main(int argc, char **argv) {
    // Setup signal handlers for cleanup
    signal(SIGINT, cleanup);
    signal(SIGTERM, cleanup);

    // Create shared memory
    shm_fd = shm_open(VCAM_SHM_NAME, O_CREAT | O_RDWR, 0666);
    if (shm_fd < 0) {
        perror("shm_open");
        return 1;
    }

    if (ftruncate(shm_fd, VCAM_SHM_SIZE) < 0) {
        perror("ftruncate");
        cleanup(0);
        return 1;
    }

    shm_base = mmap(NULL, VCAM_SHM_SIZE, PROT_READ | PROT_WRITE, MAP_SHARED, shm_fd, 0);
    if (shm_base == MAP_FAILED) {
        perror("mmap");
        cleanup(0);
        return 1;
    }

    // Initialize header
    VCamFrameHeader *hdr = vcam_header(shm_base);
    memset(hdr, 0, VCAM_HEADER_SIZE);
    hdr->magic = VCAM_MAGIC;

    uint32_t width = 640;
    uint32_t height = 480;
    if (argc >= 3) {
        width = atoi(argv[1]);
        height = atoi(argv[2]);
    }

    if (width > VCAM_MAX_WIDTH) width = VCAM_MAX_WIDTH;
    if (height > VCAM_MAX_HEIGHT) height = VCAM_MAX_HEIGHT;

    hdr->width = width;
    hdr->height = height;
    hdr->frameCount = 0;

    void *pixels = vcam_pixels(shm_base);
    size_t frame_size = VCAM_FRAME_SIZE(width, height);
    char *buffer = malloc(frame_size);

    if (!buffer) {
        fprintf(stderr, "Failed to allocate buffer\n");
        cleanup(0);
        return 1;
    }

    // Read frames from stdin indefinitely
    while (true) {
        size_t bytes_read = 0;
        while (bytes_read < frame_size) {
            ssize_t result = read(STDIN_FILENO, buffer + bytes_read, frame_size - bytes_read);
            if (result <= 0) {
                // EOF or error
                free(buffer);
                cleanup(0);
                return 0;
            }
            bytes_read += result;
        }

        // Copy frame to shared memory
        memcpy(pixels, buffer, frame_size);
        hdr->timestampUs = current_timestamp_us();
        hdr->frameCount++;
    }

    free(buffer);
    cleanup(0);
    return 0;
}
