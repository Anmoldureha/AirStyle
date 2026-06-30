# AirStyle 🎨

AirStyle is a real-time virtual camera and filter application that transforms your face into 16 different visual styles—Van Gogh, Neon, Anime, Pop art, Graffiti, and more—all controlled entirely by hand gestures.

By framing your face or region of interest with both hands, the AI defines the stylized window. Pinch your fingers to cycle through filters, or give a thumbs-up to instantly snap a screenshot.

**16 styles. Natural hand gestures. Zero clicks.**

<p align="center">
  <img src="assets/cyberpunk-filter.png" width="48%" alt="Cyberpunk/Neon Filter Preview" />
  <img src="assets/sketch-filter.png" width="48%" alt="Pencil Sketch Filter Preview" />
</p>

## 🖐️ Gesture Controls

Control the application seamlessly using on-camera hand gestures:
- **Frame Region (✋ Both Hands)**: Show both hands to define the bounding box for the filter.
- **Next Style (🤏 Right Pinch)**: Pinch your right index and thumb to cycle to the next art style.
- **Previous Style (🤏 Left Pinch)**: Pinch your left index and thumb to cycle to the previous art style.
- **Take Screenshot (👍 Thumbs Up)**: Give a thumbs-up gesture to take a screenshot of your stylized feed.

## ✨ Features
- **Real-Time Hand Tracking**: Uses MediaPipe for robust, on-device hand tracking.
- **16 Unique Art Styles**: Cycle through carefully curated filters and styles without touching your keyboard.
- **Virtual Camera Support (WIP)**: A custom DAL plugin allows you to route the stylized feed to Zoom, OBS, or other applications.
- **Built for Desktop**: Powered by Electron and Vite for a seamless desktop experience on macOS.

---

## 🙌 Credits & Inspiration
> "This guy built something that changes your face in real time using hand gestures. And it looks insane. 🤯
> 
> Viet Nguyen, a Senior AI engineer, built a personal project that transforms your face into 16 different visual styles. Van Gogh. Neon. Anime. Pop art. Graffiti. All triggered by just moving your hand.
> 
> Open your hand. AI reads the gesture. Your face transforms into a completely different art style. Almost instantly.
> 
> 16 styles. One hand movement. Zero clicks.
> 
> The wild part: he built this as a side project. Not a product. Not a startup.
> 
> Just one engineer combining two existing tools in a way nobody had thought to before.
> 
> This is what personal projects look like in 2026."

*Inspired heavily by Viet Nguyen's work, originally shared in [this post on X by Vaibhav Sisinty](https://x.com/VaibhavSisinty/status/2070798092295864336) (watch the [original video demo here](https://x.com/VaibhavSisinty/status/2070798092295864336/video/1)).*

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- macOS (for Virtual Camera native builds)

### Installation
1. Clone the repository:
```bash
git clone https://github.com/Anmoldureha/AirStyle.git
cd AirStyle
```

2. Install dependencies:
```bash
npm install
```

3. Run locally:
```bash
npm run start
```

## 🤝 Contributing

**We want to make this collaborative!** Whether you're an AI researcher, frontend developer, or C++ systems engineer, your contributions are welcome.

### How you can help
Check out the **[Issues](https://github.com/Anmoldureha/AirStyle/issues)** tab to find areas to contribute:
- **🎨 New Styles**: Add new TFLite models for creative visual effects.
- **📸 Virtual Camera**: Help port the macOS virtual camera to the modern `CMIOExtension` framework or add Windows/Linux support!
- **⚡ Performance**: Optimize WebGL context or memory handling for smoother framerates.
- **🐛 Bug Fixes**: Tackle UI quirks and improve error handling.

### Contribution Workflow
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

Let's build the most magical open-source camera tool together!
