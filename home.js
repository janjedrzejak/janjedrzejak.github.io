(() => {
  "use strict";

  const doc = document.documentElement;
  const body = document.body;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  // Language is resolved at build time. The language selector is a real link,
  // so crawlers and visitors without JavaScript receive the same document.
  const currentLanguage = doc.lang === "pl" ? "pl" : "en";
  const menuLabel = document.querySelector("[data-menu-label]");
  const interfaceLabels = {
    en: { openMenu: "Open menu", closeMenu: "Close menu" },
    pl: { openMenu: "Otwórz menu", closeMenu: "Zamknij menu" }
  };
  function updateMenuLabel(open = document.querySelector(".menu-toggle")?.getAttribute("aria-expanded") === "true") {
    if (menuLabel) menuLabel.textContent = open ? interfaceLabels[currentLanguage].closeMenu : interfaceLabels[currentLanguage].openMenu;
  }
  updateMenuLabel();

  // Dynamic year
  const year = document.getElementById("current-year");
  if (year) year.textContent = String(new Date().getFullYear());

  // Use the existing local portrait and gracefully fall back to the public GitHub avatar.
  const portraitImage = document.querySelector(".profile-portrait img");
  portraitImage?.addEventListener("error", () => {
    if (portraitImage.dataset.fallbackApplied === "true") return;
    portraitImage.dataset.fallbackApplied = "true";
    portraitImage.src = "https://avatars.githubusercontent.com/u/43744269?v=4";
  });

  // Header, progress and parallax are updated in one animation frame.
  const header = document.querySelector("[data-header]");
  const progress = document.querySelector(".page-progress span");
  const parallaxItems = [...document.querySelectorAll("[data-parallax]")];
  const mobileLayout = window.matchMedia("(max-width: 820px), (pointer: coarse)");
  let scrollY = window.scrollY;
  let ticking = false;

  function updateScrollUI() {
    const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
    const ratio = clamp(scrollY / maxScroll, 0, 1);
    if (progress) progress.style.transform = `scaleX(${ratio})`;
    if (header) header.classList.toggle("is-scrolled", scrollY > 24);

    parallaxItems.forEach((item) => {
      if (!prefersReducedMotion.matches && !mobileLayout.matches) {
        const speed = Number(item.dataset.parallax || 0);
        item.style.transform = `translate3d(0, ${scrollY * speed}px, 0)`;
      } else {
        // Remove only the inline parallax override, preserving CSS reveal/rotation.
        item.style.removeProperty("transform");
      }
    });
    ticking = false;
  }

  window.addEventListener("scroll", () => {
    scrollY = window.scrollY;
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  mobileLayout.addEventListener("change", updateScrollUI);
  prefersReducedMotion.addEventListener("change", updateScrollUI);
  updateScrollUI();

  // Accessible mobile menu.
  const menuButton = document.querySelector(".menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");

  function setMenu(open) {
    if (!menuButton || !mobileMenu) return;
    if (open) window.portfolioScroll?.lock("menu");
    menuButton.setAttribute("aria-expanded", String(open));
    mobileMenu.setAttribute("aria-hidden", String(!open));
    mobileMenu.classList.toggle("is-open", open);
    body.classList.toggle("menu-open", open);
    if (!open) window.portfolioScroll?.unlock("menu");
    updateMenuLabel(open);
  }

  menuButton?.addEventListener("click", () => {
    setMenu(menuButton.getAttribute("aria-expanded") !== "true");
  });
  mobileMenu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });

  // Split display text into individually animated words while preserving markup.
  function splitText(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => node.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    });
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);

    let index = 0;
    textNodes.forEach((node) => {
      const fragment = document.createDocumentFragment();
      const parts = node.textContent.split(/(\s+)/);
      parts.forEach((part) => {
        if (!part.trim()) {
          fragment.appendChild(document.createTextNode(part));
          return;
        }
        const outer = document.createElement("span");
        outer.className = "word";
        outer.style.setProperty("--word-index", index++);
        const inner = document.createElement("span");
        inner.textContent = part;
        outer.appendChild(inner);
        fragment.appendChild(outer);
      });
      node.parentNode.replaceChild(fragment, node);
    });
  }


  document.querySelectorAll("[data-split]").forEach(splitText);

  // Intersection-based reveal animations.
  const revealItems = [...document.querySelectorAll("[data-reveal], [data-split]")];
  if (prefersReducedMotion.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8%" });
    revealItems.forEach((item) => revealObserver.observe(item));
  }

  // Pointer-reactive background and custom cursor.
  const cursorDot = document.querySelector(".cursor-dot");
  const cursorRing = document.querySelector(".cursor-ring");
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let ringX = mouseX;
  let ringY = mouseY;

  if (finePointer && !prefersReducedMotion.matches && cursorDot && cursorRing) {
    body.classList.add("has-cursor");
    window.addEventListener("pointermove", (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      doc.style.setProperty("--mouse-x", `${(mouseX / window.innerWidth) * 100}%`);
      doc.style.setProperty("--mouse-y", `${(mouseY / window.innerHeight) * 100}%`);
      cursorDot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
    }, { passive: true });

    const cursorLoop = () => {
      ringX += (mouseX - ringX) * 0.14;
      ringY += (mouseY - ringY) * 0.14;
      cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(cursorLoop);
    };
    cursorLoop();

    document.querySelectorAll("a, button, [data-tilt], [data-project]").forEach((element) => {
      element.addEventListener("pointerenter", () => body.classList.add("cursor-active"));
      element.addEventListener("pointerleave", () => body.classList.remove("cursor-active"));
    });
  }

  // Magnetic interaction remains subtle and is disabled for touch/reduced motion.
  if (finePointer && !prefersReducedMotion.matches) {
    document.querySelectorAll(".magnetic").forEach((element) => {
      element.addEventListener("pointermove", (event) => {
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        element.style.transform = `translate3d(${x * 0.12}px, ${y * 0.12}px, 0)`;
      });
      element.addEventListener("pointerleave", () => {
        element.style.transform = "translate3d(0, 0, 0)";
      });
    });

    document.querySelectorAll("[data-tilt]").forEach((element) => {
      element.addEventListener("pointermove", (event) => {
        const rect = element.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width - 0.5;
        const py = (event.clientY - rect.top) / rect.height - 0.5;
        element.style.transform = `rotateX(${py * -2.6}deg) rotateY(${px * 3.8}deg)`;
      });
      element.addEventListener("pointerleave", () => {
        element.style.transform = "rotateX(0) rotateY(0)";
      });
    });

    document.querySelectorAll("[data-project]").forEach((card) => {
      const visual = card.querySelector(".project-visual");
      card.addEventListener("pointermove", (event) => {
        if (!visual) return;
        const rect = visual.getBoundingClientRect();
        visual.style.setProperty("--px", `${clamp(event.clientX - rect.left, 0, rect.width)}px`);
        visual.style.setProperty("--py", `${clamp(event.clientY - rect.top, 0, rect.height)}px`);
      });
    });
  }

  // Lightweight generative network canvas. No external animation library required.
  const canvas = document.getElementById("network-canvas");
  const context = canvas?.getContext("2d", { alpha: true });
  let nodes = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  let canvasFrame = 0;
  let canvasVisible = true;
  let dpr = 1;

  function nodeCount() {
    const area = canvasWidth * canvasHeight;
    return clamp(Math.round(area / 26000), 34, 78);
  }

  function createNodes() {
    nodes = Array.from({ length: nodeCount() }, (_, index) => ({
      x: Math.random() * canvasWidth,
      y: Math.random() * canvasHeight,
      vx: (Math.random() - 0.5) * 0.17,
      vy: (Math.random() - 0.5) * 0.17,
      radius: index % 11 === 0 ? 2.2 : 1.1,
      phase: Math.random() * Math.PI * 2
    }));
  }

  function resizeCanvas() {
    if (!canvas || !context) return;
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    canvasWidth = Math.max(rect.width, 1);
    canvasHeight = Math.max(rect.height, 1);
    canvas.width = Math.round(canvasWidth * dpr);
    canvas.height = Math.round(canvasHeight * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    createNodes();
  }

  function drawNetwork(time = 0) {
    if (!context || !canvas || !canvasVisible) return;
    context.clearRect(0, 0, canvasWidth, canvasHeight);
    const connectionDistance = Math.min(150, canvasWidth * 0.12);

    nodes.forEach((node, index) => {
      if (!prefersReducedMotion.matches) {
        node.x += node.vx;
        node.y += node.vy;
        if (node.x < -10 || node.x > canvasWidth + 10) node.vx *= -1;
        if (node.y < -10 || node.y > canvasHeight + 10) node.vy *= -1;
      }

      if (finePointer) {
        const dx = mouseX - node.x;
        const dy = mouseY - node.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 190 && distance > 1) {
          const force = (190 - distance) / 190;
          node.x -= (dx / distance) * force * 0.35;
          node.y -= (dy / distance) * force * 0.35;
        }
      }

      for (let j = index + 1; j < nodes.length; j++) {
        const other = nodes[j];
        const dx = node.x - other.x;
        const dy = node.y - other.y;
        const distance = Math.hypot(dx, dy);
        if (distance > connectionDistance) continue;
        const opacity = (1 - distance / connectionDistance) * 0.17;
        context.beginPath();
        context.moveTo(node.x, node.y);
        context.lineTo(other.x, other.y);
        context.strokeStyle = `rgba(112, 231, 255, ${opacity})`;
        context.lineWidth = 0.65;
        context.stroke();
      }

      const pulse = prefersReducedMotion.matches ? 1 : 0.76 + Math.sin(time * 0.001 + node.phase) * 0.24;
      context.beginPath();
      context.arc(node.x, node.y, node.radius * pulse, 0, Math.PI * 2);
      context.fillStyle = index % 11 === 0 ? "rgba(184,255,92,.8)" : "rgba(112,231,255,.52)";
      context.fill();
    });

    if (!prefersReducedMotion.matches) canvasFrame = requestAnimationFrame(drawNetwork);
  }

  if (canvas && context) {
    resizeCanvas();
    drawNetwork();
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      canvasVisible = entry.isIntersecting;
      if (canvasVisible && !prefersReducedMotion.matches && !canvasFrame) canvasFrame = requestAnimationFrame(drawNetwork);
      if (!canvasVisible && canvasFrame) {
        cancelAnimationFrame(canvasFrame);
        canvasFrame = 0;
      }
    });
    visibilityObserver.observe(canvas);
  }

  // Keep behavior correct if reduced-motion preference changes while the page is open.
  prefersReducedMotion.addEventListener?.("change", () => window.location.reload());
})();

/* Dynamic Profile */
(function dynamicProfile(){
  "use strict";
  const figure=document.querySelector(".profile-portrait");
  const frame=figure?.querySelector(".portrait-frame");
  const original=frame?.querySelector("img");
  if(!figure||!frame||!original||figure.dataset.dynamicProfile)return;
  figure.dataset.dynamicProfile="initializing";
  const pl=document.documentElement.lang==="pl";
  const language=(en,polish)=>pl?polish:en;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverable=window.matchMedia("(hover: hover) and (pointer: fine)");
  const base=new URL(".",document.currentScript?.src || document.baseURI);
  const items=[
    ["profile-leadership.webp","Digital Leadership","Przywództwo cyfrowe","AI-assisted portrait in a black T-shirt","Portret wspomagany AI w czarnym T-shircie"],
    ["profile-innovation.webp","Industry & Innovation","Przemysł i innowacje","Portrait in industrial workwear","Portret w odzieży roboczej"],
    ["profile-conference.webp","Collaboration & Discovery","Współpraca i odkrywanie","Photo from Google Cloud Summit","Zdjęcie z Google Cloud Summit"],
    ["profile-personal.webp","Beyond Technology","Poza technologią","Monochrome portrait","Portret monochromatyczny"]
  ];
  const load=(item)=>new Promise(resolve=>{
    const img=new Image();
    const timeout=setTimeout(()=>resolve(null),6000);
    img.alt=language(item[3],item[4]);
    img.decoding="async"; img.width=790; img.height=800;
    img.onload=()=>{clearTimeout(timeout);resolve({img,label:language(item[1],item[2])});};
    img.onerror=()=>{clearTimeout(timeout);resolve(null);};
    img.src=new URL("img/"+item[0],base).href;
  });
  const start=async()=>{
    const slides=(await Promise.all(items.map(load))).filter(Boolean);
    if(!slides.length){delete figure.dataset.dynamicProfile;return;}
    figure.dataset.dynamicProfile="ready";
    figure.classList.add("dp-ready");
    original.remove();
    const scan=frame.querySelector(".portrait-scan");
    for(const slide of slides){slide.img.setAttribute("aria-hidden","true");frame.insertBefore(slide.img,scan);}
    let active=0, timer=0, visible=false, hovered=false, focused=false, paused=false, touch=null;
    const meta=document.createElement("div");meta.className="dp-meta mono";
    const count=document.createElement("span");count.className="dp-count";
    const label=document.createElement("span");meta.append(label,count);
    const controls=document.createElement("div");controls.className="dp-controls mono";controls.setAttribute("role","group");controls.setAttribute("aria-label",language("Profile photos","Zdjęcia profilowe"));
    const buttons=slides.map((slide,i)=>{
      const b=document.createElement("button");b.type="button";b.className="dp-segment";b.setAttribute("aria-label",language("Show photo: ","Pokaż zdjęcie: ")+slide.label);
      const track=document.createElement("span");track.className="dp-track";const fill=document.createElement("span");fill.className="dp-fill";track.append(fill);b.append(track);
      b.addEventListener("click",()=>show(i));controls.append(b);return b;
    });
    const pause=document.createElement("button");pause.type="button";pause.className="dp-pause";controls.append(pause);
    const caption=figure.querySelector("figcaption");figure.insertBefore(meta,caption);if(slides.length>1)figure.insertBefore(controls,caption);
    function updatePause(){
      pause.disabled=reduced.matches;
      const isPaused=paused||reduced.matches;
      pause.textContent=isPaused?language("PLAY","START"):language("PAUSE","PAUZA");
      pause.setAttribute("aria-label",reduced.matches?language("Autoplay disabled: reduced motion","Automatyczna zmiana wyłączona: ograniczenie animacji"):isPaused?language("Resume slideshow","Wznów pokaz"):language("Pause slideshow","Wstrzymaj pokaz"));
    }
    function schedule(){
      clearTimeout(timer);controls.classList.remove("dp-running");updatePause();
      if(slides.length<2||paused||reduced.matches||!visible||hovered||focused||document.hidden)return;
      void controls.offsetWidth;
      controls.classList.add("dp-running");timer=setTimeout(()=>show(active+1),7000);
    }
    function show(i){
      active=(i+slides.length)%slides.length;
      slides.forEach((s,j)=>{s.img.classList.toggle("dp-visible",j===active);s.img.setAttribute("aria-hidden",String(j!==active));buttons[j].setAttribute("aria-current",String(j===active));});
      count.textContent=String(active+1).padStart(2,"0")+" / "+String(slides.length).padStart(2,"0");label.textContent=slides[active].label;
      schedule();
    }
    pause.addEventListener("click",()=>{paused=!paused;schedule();});
    figure.addEventListener("pointerenter",()=>{if(hoverable.matches){hovered=true;schedule();}});
    figure.addEventListener("pointerleave",()=>{hovered=false;schedule();});
    figure.addEventListener("focusin",()=>{focused=true;schedule();});
    figure.addEventListener("focusout",e=>{if(!figure.contains(e.relatedTarget)){focused=false;schedule();}});
    controls.addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();show(active+(e.key==="ArrowRight"?1:-1));buttons[active].focus();}});
    frame.addEventListener("pointerdown",e=>{if(e.pointerType==="touch")touch={x:e.clientX,y:e.clientY};});
    frame.addEventListener("pointerup",e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)show(active+(dx<0?1:-1));});
    frame.addEventListener("pointercancel",()=>{touch=null;});
    document.addEventListener("visibilitychange",schedule);
    reduced.addEventListener?.("change",schedule);
    if("IntersectionObserver" in window){
      new IntersectionObserver(entries=>{visible=entries[0].isIntersecting&&entries[0].intersectionRatio>=.3;schedule();},{threshold:[0,.3]}).observe(figure);
    }else{visible=true;}
    show(0);
  };
  if("IntersectionObserver" in window){
    const lazy=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){lazy.disconnect();start();}},{rootMargin:"400px"});
    lazy.observe(figure);
  }else{start();}
})();
