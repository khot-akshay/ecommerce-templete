"use client";
import React from "react";
import { motion } from "framer-motion";

const LogoLoader: React.FC = () => {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white">
      <div className="relative">
        {/* Logo Container with breathing animation */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: 0.5,
            ease: "easeOut",
          }}
          className="flex flex-col items-center gap-6"
        >
          <img
            src="/Logo.png"
            alt="BuildMart Logo"
            className="h-20 md:h-24 lg:h-32 object-contain"
          />
          
          {/* Subtle loading line */}
          <div className="w-48 h-1 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{
                repeat: Infinity,
                duration: 1.5,
                ease: "easeInOut",
              }}
              className="w-full h-full bg-primary"
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default LogoLoader;
