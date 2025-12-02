"use client";

import { motion } from "framer-motion";
import { AppCard } from "./AppCard";

const apps = [
    {
        name: "Focus Flow",
        description: "A minimalistic productivity timer designed to help you enter deep work states effortlessly.",
    },
    {
        name: "Lumina",
        description: "AI-powered photo enhancer that brings your memories to life with a single tap.",
    },
    {
        name: "Echo Notes",
        description: "Voice-first note taking app that organizes your thoughts automatically.",
    },
    {
        name: "Zen Weather",
        description: "Beautifully animated weather forecasts that calm your mind.",
    },
];

export function AppGallery() {
    return (
        <section className="px-4 py-20 max-w-6xl mx-auto">
            <motion.div
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                variants={{
                    visible: {
                        transition: {
                            staggerChildren: 0.1
                        }
                    }
                }}
            >
                {apps.map((app, index) => (
                    <motion.div
                        key={index}
                        variants={{
                            hidden: { opacity: 0, y: 20 },
                            visible: { opacity: 1, y: 0 }
                        }}
                    >
                        <AppCard {...app} />
                    </motion.div>
                ))}
            </motion.div>
        </section>
    );
}
