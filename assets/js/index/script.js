document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger, SplitText);

  // === LENIS SMOOTH SCROLL ===
  const lenis = new Lenis();
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // === LẤY DỮ LIỆU SLIDES TỪ HTML ===
  const sliderDataContainer = document.querySelector(".slider-data");
  if (!sliderDataContainer) {
    console.error("Không tìm thấy .slider-data");
    return;
  }

  const sliderItems = sliderDataContainer.querySelectorAll(".slider-item");
  if (sliderItems.length === 0) {
    console.error("Không có .slider-item nào trong .slider-data");
    return;
  }

  const slides = Array.from(sliderItems)
    .map((item) => {
      const img = item.querySelector(".image img");
      const titleEl = item.querySelector(".title");
      return {
        image: img ? img.src : "",
        title: titleEl ? titleEl.textContent.trim().replace(/\s+/g, " ") : "",
      };
    })
    .filter((slide) => slide.image && slide.title);

  if (slides.length === 0) {
    console.error("Không có slide hợp lệ nào (thiếu ảnh hoặc tiêu đề).");
    return;
  }

  // === DOM ELEMENTS ===
  const progressBar = document.querySelector(".slider-progress");
  const sliderImages = document.querySelector(".slider-images");
  const sliderTitle = document.querySelector(".slider-title");
  const sliderIndices = document.querySelector(".slider-indices");

  // === STATE ===
  let activeSlide = 0;
  let currentSplit = null;

  // === TÍNH KHOẢNG CÁCH PIN ===
  const pinDistance = window.innerHeight * slides.length;

  // === TẠO CHỈ SỐ (INDICES) ===
  function createIndices() {
    sliderIndices.innerHTML = "";
    slides.forEach((_, index) => {
      const indexNum = (index + 1).toString().padStart(2, "0");
      const indicator = document.createElement("p");
      indicator.dataset.index = index;
      indicator.innerHTML = `
        <span class="marker"></span>
        <span class="index">${indexNum}</span>
      `;
      sliderIndices.appendChild(indicator);

      // Thiết lập trạng thái ban đầu
      if (index === 0) {
        gsap.set(indicator.querySelector(".index"), { opacity: 1 });
        gsap.set(indicator.querySelector(".marker"), { scaleX: 1 });
      } else {
        gsap.set(indicator.querySelector(".index"), { opacity: 0.35 });
        gsap.set(indicator.querySelector(".marker"), { scaleX: 0 });
      }
    });
  }

  // === HIỆU ỨNG CHUYỂN ẢNH ===
  function animateNewSlide(index) {
    const newImg = document.createElement("img");
    newImg.src = slides[index].image;
    newImg.alt = `Slide ${index + 1}`;
    newImg.loading = "lazy";

    gsap.set(newImg, { opacity: 0, scale: 1.1 });
    sliderImages.appendChild(newImg);

    gsap.to(newImg, { opacity: 1, duration: 0.5, ease: "power2.out" });
    gsap.to(newImg, { scale: 1, duration: 1, ease: "power2.out" });

    // Giữ tối đa 3 ảnh để tránh memory leak
    const allImgs = sliderImages.querySelectorAll("img");
    if (allImgs.length > 3) {
      const removeCount = allImgs.length - 3;
      for (let i = 0; i < removeCount; i++) {
        allImgs[i].remove();
      }
    }

    animateNewTitle(index);
    animateIndicators(index);
  }

  // === HIỆU ỨNG CHỈ SỐ ===
  function animateIndicators(index) {
    const indicators = sliderIndices.querySelectorAll("p");
    indicators.forEach((el, i) => {
      const marker = el.querySelector(".marker");
      const num = el.querySelector(".index");
      if (i === index) {
        gsap.to(num, { opacity: 1, duration: 0.3, ease: "power2.out" });
        gsap.to(marker, { scaleX: 1, duration: 0.3, ease: "power2.out" });
      } else {
        gsap.to(num, { opacity: 0.5, duration: 0.3, ease: "power2.out" });
        gsap.to(marker, { scaleX: 0, duration: 0.3, ease: "power2.out" });
      }
    });
  }

  // === HIỆU ỨNG TIÊU ĐỀ (SplitText) ===
  function animateNewTitle(index) {
    if (currentSplit) currentSplit.revert();

    sliderTitle.innerHTML = `<h1>${slides[index].title}</h1>`;

    currentSplit = new SplitText(sliderTitle.querySelector("h1"), {
      type: "lines",
      linesClass: "line",
    });

    gsap.set(currentSplit.lines, { opacity: 0, yPercent: 100 });
    gsap.to(currentSplit.lines, {
      yPercent: 0,
      opacity: 1,
      duration: 0.75,
      stagger: 0.1,
      ease: "power3.out",
    });
  }

  // === KHỞI TẠO ===
  createIndices();
  animateNewSlide(0); // Hiển thị slide đầu tiên ngay lập tức

  // === SCROLLTRIGGER CHÍNH ===
  ScrollTrigger.create({
    trigger: ".slider",
    start: "top top",
    end: `+=${pinDistance}px`,
    scrub: 1,
    pin: true,
    pinSpacing: true,
    onUpdate: (self) => {
      gsap.set(progressBar, { scaleY: self.progress });

      const currentSlide = Math.floor(self.progress * slides.length);
      if (activeSlide !== currentSlide && currentSlide < slides.length) {
        activeSlide = currentSlide;
        animateNewSlide(activeSlide);
      }
    },
  });
});
