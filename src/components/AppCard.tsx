"use client";

import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";

interface AppCardProps {
    name: string;
    description: string;
    iconUrl?: string;
    link?: string;
}

export function AppCard({ name, description, iconUrl }: AppCardProps) {
    return (
        <motion.div
            whileHover={{ scale: 1.02 }}
            className="group relative p-6 rounded-2xl bg-zinc-800 border border-card-border hover:border-accent/50 transition-colors duration-300 overflow-hidden"
        >
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight className="w-5 h-5 text-accent" />
            </div>

            <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-gray-800 to-black flex items-center justify-center shrink-0 border border-card-border">
                    {/* Placeholder for icon if no URL provided */}
                    {iconUrl ? (
                        <Image src={iconUrl} alt={name} width={64} height={64} className="rounded-xl" />
                    ) : (
                        <span className="text-2xl font-bold text-gray-600">{name[0]}</span>
                    )}
                </div>
                <div>
                    <h3 className="text-xl font-semibold mb-2 group-hover:text-accent transition-colors">{name}</h3>
                    <p className="text-secondary text-sm leading-relaxed">{description}</p>
                </div>
            </div>
        </motion.div>
    );
}
