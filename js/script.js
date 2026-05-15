(() => {
  const canvas = document.getElementById("particle-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const particles = [];

  if (!canvas || !ctx) {
    return;
  }

  function getPerfProfile() {
    const mem = Number(navigator.deviceMemory || 0);
    const cpu = Number(navigator.hardwareConcurrency || 0);
    const narrow = window.innerWidth <= 420;
    const lowEnd = Boolean(
      isCoarsePointer && (
        narrow ||
        (mem > 0 && mem <= 4) ||
        (cpu > 0 && cpu <= 4)
      )
    );

    if (prefersReducedMotion) {
      return {
        lowEnd: true,
        particleCount: 0,
        connectDistance: 0,
        targetFps: 0,
        particleBlur: 0,
        lineOpacityFactor: 0
      };
    }

    if (lowEnd) {
      return {
        lowEnd: true,
        particleCount: 24,
        connectDistance: 88,
        targetFps: 30,
        particleBlur: 8,
        lineOpacityFactor: 0.12
      };
    }

    if (isCoarsePointer) {
      return {
        lowEnd: false,
        particleCount: 34,
        connectDistance: 104,
        targetFps: 40,
        particleBlur: 10,
        lineOpacityFactor: 0.16
      };
    }

    return {
      lowEnd: false,
      particleCount: 55,
      connectDistance: 120,
      targetFps: 60,
      particleBlur: 14,
      lineOpacityFactor: 0.22
    };
  }

  let profile = getPerfProfile();
  let frameInterval = profile.targetFps > 0 ? 1000 / profile.targetFps : 0;
  let lastFrame = 0;
  let animationHandle = 0;

  function sizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function random(min, max) {
    return Math.random() * (max - min) + min;
  }

  class Particle {
    constructor() {
      this.reset(true);
    }

    reset(initial = false) {
      this.x = initial ? random(0, canvas.width) : random(-30, canvas.width + 30);
      this.y = initial ? random(0, canvas.height) : random(-30, canvas.height + 30);
      this.radius = random(0.8, profile.lowEnd ? 1.8 : 2.2);
      this.speedX = random(-0.26, 0.26);
      this.speedY = random(-0.2, 0.2);
      this.alpha = random(0.2, 0.7);
      this.pulse = random(0.002, 0.009);
      this.pulseDirection = Math.random() > 0.5 ? 1 : -1;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      this.alpha += this.pulse * this.pulseDirection;
      if (this.alpha > 0.75 || this.alpha < 0.15) {
        this.pulseDirection *= -1;
      }

      if (
        this.x < -40 ||
        this.x > canvas.width + 40 ||
        this.y < -40 ||
        this.y > canvas.height + 40
      ) {
        this.reset();
      }
    }

    draw() {
      ctx.beginPath();
      ctx.fillStyle = `rgba(0, 194, 255, ${this.alpha})`;
      ctx.shadowBlur = profile.particleBlur;
      ctx.shadowColor = "rgba(0, 194, 255, 0.8)";
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  function connectParticles() {
    if (profile.connectDistance <= 0) {
      return;
    }

    const connectDistance = profile.connectDistance;

    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const distance = Math.hypot(dx, dy);

        if (distance < connectDistance) {
          const opacity = (1 - distance / connectDistance) * profile.lineOpacityFactor;
          ctx.beginPath();
          ctx.strokeStyle = `rgba(63, 169, 245, ${opacity})`;
          ctx.lineWidth = 1;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }
    }
  }

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < profile.particleCount; i += 1) {
      particles.push(new Particle());
    }
  }

  function drawFrame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach((particle) => {
      particle.update();
      particle.draw();
    });

    connectParticles();
  }

  function animateParticles(time) {
    if (profile.targetFps <= 0) {
      return;
    }

    if (!lastFrame) {
      lastFrame = time;
    }

    const elapsed = time - lastFrame;
    if (elapsed >= frameInterval) {
      drawFrame();
      lastFrame = time - (elapsed % frameInterval);
    }

    animationHandle = requestAnimationFrame(animateParticles);
  }

  function startAnimation() {
    if (profile.targetFps <= 0 || animationHandle) {
      return;
    }

    animationHandle = requestAnimationFrame(animateParticles);
  }

  function stopAnimation() {
    if (!animationHandle) {
      return;
    }

    cancelAnimationFrame(animationHandle);
    animationHandle = 0;
    lastFrame = 0;
  }

  function setupRevealOnScroll() {
    const revealElements = document.querySelectorAll(".reveal-on-scroll");

    if (!("IntersectionObserver" in window)) {
      revealElements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    revealElements.forEach((el) => revealObserver.observe(el));
  }

  function setupButtonPulse() {
    const cards = document.querySelectorAll(".gaming-card");

    cards.forEach((card, index) => {
      card.style.animationDelay = `${index * 0.2}s`;
    });
  }

  function setupCardInteractivity() {
    if (prefersReducedMotion || isCoarsePointer) {
      return;
    }

    const cards = document.querySelectorAll(".gaming-card");

    cards.forEach((card) => {
      let framePending = false;
      let pointerX = 0;
      let pointerY = 0;

      const reset = () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "50%");
      };

      const applyTilt = () => {
        framePending = false;
        const rect = card.getBoundingClientRect();
        const x = pointerX - rect.left;
        const y = pointerY - rect.top;

        const rx = ((rect.height / 2 - y) / rect.height) * 9;
        const ry = ((x - rect.width / 2) / rect.width) * 9;

        card.style.setProperty("--mx", `${x}px`);
        card.style.setProperty("--my", `${y}px`);
        card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
        card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      };

      card.addEventListener("pointermove", (event) => {
        pointerX = event.clientX;
        pointerY = event.clientY;

        if (!framePending) {
          framePending = true;
          requestAnimationFrame(applyTilt);
        }
      });

      card.addEventListener("pointerleave", reset);
      card.addEventListener("blur", reset);
    });
  }

  function applyResponsiveProfile() {
    profile = getPerfProfile();
    frameInterval = profile.targetFps > 0 ? 1000 / profile.targetFps : 0;

    stopAnimation();

    if (profile.particleCount <= 0) {
      particles.length = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    initParticles();

    if (!document.hidden) {
      startAnimation();
    }
  }

  sizeCanvas();
  setupRevealOnScroll();
  setupButtonPulse();
  setupCardInteractivity();
  applyResponsiveProfile();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopAnimation();
      return;
    }

    startAnimation();
  });

  let resizeDebounce = 0;
  window.addEventListener("resize", () => {
    sizeCanvas();
    clearTimeout(resizeDebounce);
    resizeDebounce = window.setTimeout(applyResponsiveProfile, 160);
  });
})();
