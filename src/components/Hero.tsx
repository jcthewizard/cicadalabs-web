"use client";

import { motion } from "framer-motion";

export function Hero() {
    return (
        <section className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
            >
                <h1 className="text-6xl md:text-8xl font-bold tracking-tighter mb-6 bg-gradient-to-b from-primary to-secondary bg-clip-text text-transparent">
                    Cicada Labs
                </h1>
                <p className="text-xl md:text-2xl text-secondary max-w-2xl mx-auto font-light">
                    Crafting digital experiences that resonate.
                </p>
            </motion.div>
        </section>
    );
}
