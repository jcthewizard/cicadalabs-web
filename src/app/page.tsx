"use client";

import { motion, useScroll, useTransform, useMotionValueEvent } from "framer-motion";
import CircularGallery from "@/components/CircularGallery";
import { useRef, useState } from "react";

const apps = [
  {
    image: "https://images.unsplash.com/photo-1555774698-0b77e0d5fac6?q=80&w=800&auto=format&fit=crop",
    text: "Focus Flow",
    description: "Master your time with deep work sessions.",
    longDescription: "Focus Flow helps you achieve flow state by blocking distractions and managing your energy cycles. Includes customizable timers, ambient soundscapes, and detailed productivity analytics.",
    downloads: "2.5M+",
    rating: 4.8
  },
  {
    image: "https://images.unsplash.com/photo-1535905557558-afc4877a26fc?q=80&w=800&auto=format&fit=crop",
    text: "Lumina",
    description: "Enhance your photos with AI-powered magic.",
    longDescription: "Professional-grade photo editing made accessible. Lumina uses advanced machine learning to intelligently adjust lighting, color, and composition in seconds.",
    downloads: "1.2M+",
    rating: 4.9
  },
  {
    image: "https://images.unsplash.com/photo-1587620962725-abab7fe55159?q=80&w=800&auto=format&fit=crop",
    text: "Echo Notes",
    description: "Voice-first notes that organize themselves.",
    longDescription: "Just speak your thoughts, and Echo Notes captures, transcribes, and organizes them into actionable items, summaries, and searchable tags automatically.",
    downloads: "850k+",
    rating: 4.7
  },
  {
    image: "https://images.unsplash.com/photo-1516245834210-c4c14278733f?q=80&w=800&auto=format&fit=crop",
    text: "Zen Weather",
    description: "Weather forecasts that bring you peace.",
    longDescription: "A minimal weather app that focuses on what you need to know. Features beautiful, calming animations that reflect the current weather conditions.",
    downloads: "3.1M+",
    rating: 4.6
  },
  {
    image: "https://images.unsplash.com/photo-1611162617474-5b21e879e113?q=80&w=800&auto=format&fit=crop",
    text: "Cicada",
    description: "The silent hum of productivity.",
    longDescription: "Our flagship OS enhancement tool. Cicada optimizes your device's background processes to improve battery life and performance without you lifting a finger.",
    downloads: "5M+",
    rating: 4.9
  },
  {
    image: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop",
    text: "Orbit",
    description: "Navigate your digital universe.",
    longDescription: "A spatial file manager that lets you organize your digital life in 3D space. Intuitive, fast, and visually stunning way to manage your files.",
    downloads: "900k+",
    rating: 4.5
  },
];

export default function Home() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [introDismissed, setIntroDismissed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();

  // Opacity of the title: fades out as you scroll down
  const titleOpacity = useTransform(scrollY, [0, 300], [1, 0]);
  // Y position of the title: moves up slightly
  const titleY = useTransform(scrollY, [0, 300], [0, -100]);

  // Opacity of the gallery: starts faded, becomes fully visible
  const galleryOpacity = useTransform(scrollY, [0, 300], [0.2, 1]);
  // Scale of the gallery: starts slightly smaller, grows to full size
  const galleryScale = useTransform(scrollY, [0, 300], [0.9, 1]);

  // Info opacity: inverse of title opacity, but with a slight delay/threshold
  const infoOpacity = useTransform(scrollY, [200, 400], [0, 1]);

  // Logo opacity: appears when intro is dismissed
  // We can use a simple state-based opacity or motion value

  // Listen to scroll to trigger dismissal
  useMotionValueEvent(scrollY, "change", (latest) => {
    if (!introDismissed && latest > 300) {
      setIntroDismissed(true);
      // Lock body scroll
      document.body.style.overflow = "hidden";
    }
  });

  return (
    <main className="relative bg-background text-foreground overflow-x-hidden">
      {/* Fixed container for the visual elements */}
      <div className="fixed inset-0 w-full h-full flex items-center justify-center overflow-hidden">

        {/* Top Left Logo - Only visible when intro is dismissed */}
        <motion.div
          className="absolute top-8 left-8 z-30"
          initial={{ opacity: 0 }}
          animate={{ opacity: introDismissed ? 1 : 0 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
        >
          <h3 className="text-xl font-bold tracking-tighter text-white">Cicada Labs</h3>
        </motion.div>

        {/* Gallery Layer */}
        <motion.div
          className="absolute inset-0 z-0"
          style={{
            opacity: introDismissed ? 1 : galleryOpacity,
            scale: introDismissed ? 1 : galleryScale
          }}
        >
          <CircularGallery
            items={apps}
            bend={3}
            textColor="#ffffff"
            borderRadius={0.05}
            font="bold 30px Arial"
            onIndexChange={setActiveIndex}
            active={introDismissed}
            scrollSpeed={1}
          />
        </motion.div>

        {/* Title Layer - Only visible if NOT dismissed */}
        {!introDismissed && (
          <motion.div
            className="relative z-10 text-center pointer-events-none"
            style={{ opacity: titleOpacity, y: titleY }}
          >
            <h1 className="text-8xl md:text-9xl font-bold tracking-tighter mb-4 text-white">
              Cicada Labs
            </h1>
            <p className="text-xl md:text-2xl text-gray-400 font-light tracking-widest uppercase">
              Digital Experience Studio
            </p>
            <div className="mt-12 animate-bounce opacity-50">
              <p className="text-sm">Scroll to explore</p>
            </div>
          </motion.div>
        )}

        {/* App Info Layer - Only visible if dismissed (or we can keep the scroll fade logic) */}
        {/* User said "once title is swiped up... stays there". So we can switch to fully visible once dismissed */}
        <motion.div
          className="absolute inset-0 z-20 pointer-events-none flex flex-col items-center justify-between py-12 md:py-20"
          style={{ opacity: introDismissed ? 1 : infoOpacity }}
        >
          {/* Name above */}
          <div className="text-center w-full px-4 mt-4 md:mt-8">
            <h2 className="text-2xl md:text-4xl font-thin tracking-[0.2em] text-white uppercase drop-shadow-2xl">
              {apps[activeIndex]?.text}
            </h2>
          </div>

          {/* Description below */}
          <div className="text-center w-full px-4 mb-8 md:mb-12">
            <p className="text-xs md:text-sm text-gray-400 max-w-md mx-auto font-light tracking-widest uppercase opacity-80">
              {apps[activeIndex]?.description}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Scroll spacer - removed once dismissed to prevent scrolling back up? */}
      {/* Actually, if we set overflow:hidden on body, this spacer doesn't matter. */}
      {/* But we need it initially to allow the scroll interaction. */}
      {!introDismissed && <div className="h-[200vh]" ref={containerRef} />}
    </main>
  );
}
