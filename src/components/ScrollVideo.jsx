import React, { useRef, useEffect } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';

const ScrollVideo = () => {
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });

  // Refined spring for "heavier", cinematic feel
  // Refined for maximum "liquid" smoothness
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 40,
    damping: 25,
    restDelta: 0.001
  });

  // Cinematic Transforms synced to smoothProgress
  const scale = useTransform(smoothProgress, [0, 0.8, 1], [1, 1.1, 1.2]);
  const blur = useTransform(smoothProgress, [0.8, 1], ["blur(0px)", "blur(10px)"]);
  const videoOpacity = useTransform(smoothProgress, [0.8, 1], [0.8, 0.4]);
  const overlayOpacity = useTransform(smoothProgress, [0.7, 1], [0.6, 0.9]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Load metadata to get duration
    const handleLoadedMetadata = () => {
      console.log('Video duration:', video.duration);
      // Initialize video position based on current scroll
      video.currentTime = smoothProgress.get() * video.duration;
    };
    
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    // Explicitly load the video
    video.load();

    // Manual scrubbing logic
    const unsubscribe = smoothProgress.on("change", (v) => {
      if (video.duration && !isNaN(video.duration)) {
        // Use requestAnimationFrame for smoother updates
        requestAnimationFrame(() => {
          video.currentTime = v * video.duration;
        });
      }
    });

    return () => {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      unsubscribe();
    };
  }, [smoothProgress]);

  return (
    <div ref={containerRef} className="relative h-[600vh] w-full bg-background">
      <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
        {/* Background Overlay for better text readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background z-10 pointer-events-none opacity-60" />
        
        <motion.video
          ref={videoRef}
          src="/assets/video.mp4"
          className="w-full h-full object-cover"
          style={{ 
            scale,
            filter: blur,
            opacity: videoOpacity
          }}
          muted
          playsInline
          preload="auto"
        />

        {/* Dynamic Dark Overlay for transition */}
        <motion.div 
          className="absolute inset-0 bg-black z-15 pointer-events-none"
          style={{ opacity: useTransform(smoothProgress, [0.8, 1], [0, 0.5]) }}
        />

        {/* Overlay Content */}
        <motion.div 
          className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-4"
          style={{ opacity: useTransform(smoothProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0]) }}
        >
          <motion.h2 
            className="text-5xl md:text-7xl font-heading font-extrabold text-gradient mb-6"
            style={{ y: useTransform(smoothProgress, [0, 1], [50, -50]) }}
          >
            Circular Economy <br /> 
            <span className="text-white">In Motion</span>
          </motion.h2>
          <motion.p 
            className="text-xl text-emerald-100 max-w-2xl mx-auto backdrop-blur-sm bg-black/20 p-4 rounded-xl border border-white/5"
            style={{ y: useTransform(smoothProgress, [0, 1], [100, -100]) }}
          >
            Watch how we process every piece of electronic waste into valuable raw materials for a cleaner future.
          </motion.p>
        </motion.div>

        {/* Scroll Indicator */}
        <motion.div 
          className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2"
          style={{ opacity: useTransform(smoothProgress, [0, 0.05], [1, 0]) }}
        >
          <span className="text-emerald-400/60 text-xs font-bold tracking-widest uppercase mb-2">Scroll To Explore</span>
          <div className="w-[1px] h-12 bg-gradient-to-b from-emerald-400 to-transparent animate-bounce" />
        </motion.div>

        {/* Floating Accent Brackets */}
        <div className="absolute top-1/2 left-10 -translate-y-1/2 w-32 h-64 border-l-2 border-t-2 border-primary/20 rounded-tl-3xl z-10 animate-pulse-slow" />
        <div className="absolute bottom-1/2 right-10 translate-y-1/2 w-32 h-64 border-r-2 border-b-2 border-primary/20 rounded-br-3xl z-10 animate-pulse-slow" />
      </div>
    </div>
  );
};

export default ScrollVideo;
