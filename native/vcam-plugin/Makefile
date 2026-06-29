PLUGIN_NAME = vcam-plugin
BUNDLE_DIR = $(PLUGIN_NAME).plugin
BINARY = $(PLUGIN_NAME)

SRC = vcam-plugin.c
FRAMEWORKS = -framework CoreMediaIO -framework CoreVideo -framework CoreMedia -framework CoreFoundation
CFLAGS = -Wall -O2 -fobjc-arc -mmacosx-version-min=10.15
LDFLAGS = -bundle $(FRAMEWORKS)

all: $(BUNDLE_DIR)

$(BUNDLE_DIR): $(BINARY) Info.plist
	mkdir -p $(BUNDLE_DIR)/Contents/MacOS
	mkdir -p $(BUNDLE_DIR)/Contents/Resources
	cp $(BINARY) $(BUNDLE_DIR)/Contents/MacOS/
	cp Info.plist $(BUNDLE_DIR)/Contents/
	touch $(BUNDLE_DIR)

$(BINARY): $(SRC)
	$(CC) $(CFLAGS) $(LDFLAGS) -o $@ $<

clean:
	rm -rf $(BINARY) $(BUNDLE_DIR)

install: $(BUNDLE_DIR)
	sudo rm -rf /Library/CoreMediaIO/Plug-Ins/DAL/$(BUNDLE_DIR)
	sudo cp -R $(BUNDLE_DIR) /Library/CoreMediaIO/Plug-Ins/DAL/
	sudo chown -R root:wheel /Library/CoreMediaIO/Plug-Ins/DAL/$(BUNDLE_DIR)
	@echo "Installed! Restart any app using cameras."

uninstall:
	sudo rm -rf /Library/CoreMediaIO/Plug-Ins/DAL/$(BUNDLE_DIR)
	@echo "Uninstalled."

.PHONY: all clean install uninstall
