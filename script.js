const header = document.querySelector("body > header");
const pageSecondaryHeader = document.querySelector("body > .page-secondary-header");
const homeFeed = document.querySelector(".home-feed");
const newsletterArchive = document.querySelector(".newsletter-archive");
const newsletterViewport = document.querySelector("[data-newsletter-viewport]");
const newsletterGrid = document.querySelector("#newsletter-grid");
const newsletterPreviousButton = document.querySelector("[data-newsletter-previous]");
const newsletterNextButton = document.querySelector("[data-newsletter-next]");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const primaryNav = document.querySelector(".primary-nav");
const primaryNavToggle = document.querySelector(".primary-nav__toggle");
const compactNavigationQuery = window.matchMedia("(max-width: 860px)");
const verticalLayoutQuery = window.matchMedia("(max-width: 860px), (orientation: portrait)");
const documentRoot = document.documentElement;
const isProjectPage = document.body.classList.contains("projects-page") || document.body.classList.contains("project-detail-page");
const isProjectDetailPage = document.body.classList.contains("project-detail-page");
const animationSwitch = document.querySelector("[data-animation-switch]");
const animationsOff = () => !isProjectDetailPage && documentRoot.classList.contains("animations-off");
const prefersLessMotion = () => reducedMotionQuery.matches || animationsOff();

if (animationSwitch) {
    animationSwitch.checked = !documentRoot.classList.contains("animations-off");
    animationSwitch.addEventListener("change", () => {
        documentRoot.classList.toggle("animations-off", !animationSwitch.checked);
        try {
            localStorage.setItem("purgateam-animations", animationSwitch.checked ? "on" : "off");
        } catch {
            // The switch still works for this page if storage is unavailable.
        }

        if (animationsOff()) {
            document.body.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
            documentRoot.classList.remove("page-transition-arriving", "page-transition-leaving");
            homeFeed?.classList.add("is-revealed");
            teamSection?.classList.add("is-revealed");
            teamSelectionClones.forEach((clone) => clone.remove());
            teamSelectionClones = [];
            teamSelectionAnimations = [];
            isTeamMemberAnimating = false;
            homeFeed?.style.removeProperty("--checker-parallax");
            newsletterArchive?.style.removeProperty("--newsletter-checker-parallax");
        }

        updateHeaderVisibility();
        updateProjectsParallax();
    });
}

if (isProjectPage) {
    if ("scrollRestoration" in window.history) {
        window.history.scrollRestoration = "manual";
    }

    const resetProjectPageScroll = () => window.scrollTo(0, 0);

    resetProjectPageScroll();
    window.addEventListener("beforeunload", resetProjectPageScroll);
    window.addEventListener("pagehide", resetProjectPageScroll);
    window.addEventListener("pageshow", resetProjectPageScroll);
    window.requestAnimationFrame(resetProjectPageScroll);
}

function holdPrimaryHeaderHidden() {
    if (!header) {
        return;
    }

    documentRoot.classList.add("primary-header-forced-hidden");
    header.classList.add("nav-hidden");
    closePrimaryNavigation();
}

function releasePrimaryHeaderVisibilityLock() {
    documentRoot.classList.remove("primary-header-forced-hidden");
    header?.classList.remove("nav-hidden");
}

document.querySelectorAll(".secondary-header__socials a").forEach((socialLink) => {
    const baseIcon = socialLink.querySelector(".social-icon--base");

    if (!baseIcon || socialLink.querySelector(".social-icon--shadow")) {
        return;
    }

    const shadowIcon = baseIcon.cloneNode(false);
    shadowIcon.className = "social-icon--shadow";
    shadowIcon.alt = "";
    shadowIcon.setAttribute("aria-hidden", "true");
    socialLink.insertBefore(shadowIcon, baseIcon);
    socialLink.classList.add("has-layered-social-shadow");
});

if (documentRoot.classList.contains("animations-off")) {
    window.name = "";
    documentRoot.classList.remove("page-transition-arriving");
}

if (documentRoot.classList.contains("page-transition-arriving")) {
    if (window.name === "purgateam-page-transition") {
        window.name = "";
    }

    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            documentRoot.classList.remove("page-transition-arriving");
        });
    });
}

function closePrimaryNavigation() {
    if (!header || !primaryNavToggle) {
        return;
    }

    header.classList.remove("nav-menu-open");
    primaryNavToggle.setAttribute("aria-expanded", "false");
    primaryNavToggle.setAttribute("aria-label", "Open navigation");
}

if (header && primaryNav && primaryNavToggle) {
    primaryNavToggle.addEventListener("click", () => {
        const willOpen = !header.classList.contains("nav-menu-open");
        header.classList.toggle("nav-menu-open", willOpen);
        primaryNavToggle.setAttribute("aria-expanded", String(willOpen));
        primaryNavToggle.setAttribute("aria-label", willOpen ? "Close navigation" : "Open navigation");
    });

    primaryNav.addEventListener("click", (event) => {
        if (event.target.closest("a")) {
            closePrimaryNavigation();
        }
    });

    document.addEventListener("pointerdown", (event) => {
        if (header.classList.contains("nav-menu-open") && !primaryNav.contains(event.target) && !primaryNavToggle.contains(event.target)) {
            closePrimaryNavigation();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && header.classList.contains("nav-menu-open")) {
            closePrimaryNavigation();
            primaryNavToggle.focus();
        }
    });

    compactNavigationQuery.addEventListener("change", closePrimaryNavigation);
}

//page transitions

let pageTransitionRunning = false;

document.querySelectorAll("[data-site-transition]").forEach((link) => {
    link.addEventListener("click", (event) => {
        if (pageTransitionRunning || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }

        if (documentRoot.classList.contains("animations-off")) {
            window.name = "";
            return;
        }

        event.preventDefault();
        pageTransitionRunning = true;
        closePrimaryNavigation();
        header?.classList.remove("nav-hidden");
        documentRoot.classList.add("page-transition-leaving");

        const destination = link.href;
        const startingScroll = window.scrollY;
        const transitionDuration = prefersLessMotion() ? 0 : 900;
        const transitionStart = performance.now();

        const finishTransition = () => {
            window.scrollTo(0, 0);
            window.name = "purgateam-page-transition";
            window.setTimeout(() => {
                window.location.href = destination;
            }, prefersLessMotion() ? 0 : 120);
        };

        if (!transitionDuration) {
            finishTransition();
            return;
        }

        const scrollToTop = (timestamp) => {
            const progress = Math.min(1, (timestamp - transitionStart) / transitionDuration);
            const easedProgress = 1 - Math.pow(1 - progress, 4);
            window.scrollTo(0, startingScroll * (1 - easedProgress));

            if (progress < 1) {
                window.requestAnimationFrame(scrollToTop);
            } else {
                finishTransition();
            }
        };

        window.requestAnimationFrame(scrollToTop);
    });
});

let lastScrollPosition = window.scrollY;
let scrollFrameRequested = false;
let secondaryCollapseTimer;

const secondaryCollapsePoint = 40;
const secondaryRevealPoint = 4;
const secondaryTransitionDuration = 500;
const feedRevealPoint = 90;
const feedHidePoint = 24;
const homeTopExitPoint = 40;
const homeTopEnterPoint = 4;

let navigationCanHide = window.scrollY > secondaryCollapsePoint;

if (window.scrollY > secondaryCollapsePoint) {
    header.classList.add("secondary-collapsed");
}

if (homeFeed && window.scrollY > feedRevealPoint) {
    homeFeed.classList.add("is-revealed");
}

if (!animationsOff() && window.scrollY > homeTopExitPoint) {
    document.body.classList.remove("home-at-top");
}

function updateHomeFeedEffects(currentScrollPosition) {
    if (animationsOff() && homeFeed) {
        document.body.classList.remove("home-at-top", "mobile-ambition-expanded");
        homeFeed.classList.add("is-revealed");
        teamSection?.classList.add("is-revealed");
        homeFeed.style.removeProperty("--checker-parallax");
        return;
    }

    if (verticalLayoutQuery.matches && homeFeed) {
        const ambitionExpandPoint = 28;
        const ambitionCollapsePoint = 260;
        const mobileFeedRevealPoint = 280;
        const mobileFeedHidePoint = 230;
        const ambitionExpanded = currentScrollPosition >= ambitionExpandPoint && currentScrollPosition < ambitionCollapsePoint;

        document.body.classList.toggle("mobile-ambition-expanded", ambitionExpanded);
        document.body.classList.toggle("home-at-top", currentScrollPosition < ambitionCollapsePoint);
        updateTeamSectionReveal(currentScrollPosition);

        if (currentScrollPosition > mobileFeedRevealPoint) {
            homeFeed.classList.add("is-revealed");
        } else if (currentScrollPosition < mobileFeedHidePoint) {
            homeFeed.classList.remove("is-revealed");
        }

        if (prefersLessMotion()) {
            homeFeed.style.removeProperty("--checker-parallax");
            return;
        }

        const parallaxOffset = Math.max(0, currentScrollPosition * 0.5);
        homeFeed.style.setProperty("--checker-parallax", `${parallaxOffset}px`);
        return;
    }

    document.body.classList.remove("mobile-ambition-expanded");

    if (currentScrollPosition > homeTopExitPoint) {
        document.body.classList.remove("home-at-top");
    } else if (currentScrollPosition <= homeTopEnterPoint) {
        document.body.classList.add("home-at-top");
    }

    updateTeamSectionReveal(currentScrollPosition);

    if (!homeFeed) {
        return;
    }

    if (currentScrollPosition > feedRevealPoint) {
        homeFeed.classList.add("is-revealed");
    } else if (currentScrollPosition < feedHidePoint) {
        homeFeed.classList.remove("is-revealed");
    }

    if (prefersLessMotion()) {
        homeFeed.style.removeProperty("--checker-parallax");
        return;
    }

    const parallaxOffset = Math.max(0, currentScrollPosition * 0.5);
    homeFeed.style.setProperty("--checker-parallax", `${parallaxOffset}px`);
}

// newsletter page

function updateNewsletterArchiveEffects(currentScrollPosition) {
    if (!newsletterArchive) {
        return;
    }

    if (prefersLessMotion()) {
        newsletterArchive.style.removeProperty("--newsletter-checker-parallax");
        return;
    }

    const parallaxOffset = Math.max(0, currentScrollPosition * 0.5);
    newsletterArchive.style.setProperty("--newsletter-checker-parallax", `${parallaxOffset}px`);
}


function createPatreonNewsletterCard(post, index) {
    const motionPresets = [
        ["4.8s", "-1.2s", "6.4s", "-0.8s", "-0.85deg"],
        ["5.2s", "-2.6s", "7.1s", "-1.7s", "0.65deg"],
        ["5s", "-1.8s", "6.7s", "-2.1s", "-0.35deg"],
        ["5.5s", "-3.3s", "7.5s", "-0.9s", "0.8deg"],
        ["5.1s", "-2.4s", "6.6s", "-1.3s", "-0.6deg"],
        ["5.7s", "-4.1s", "7.8s", "-2.4s", "0.45deg"]
    ];
    const [floatDuration, floatDelay, swayDuration, swayDelay, rotation] = motionPresets[index % motionPresets.length];
    const wrapper = document.createElement("div");
    const link = document.createElement("a");
    const imageWrap = document.createElement("div");
    const image = document.createElement("img");
    const content = document.createElement("div");
    const time = document.createElement("time");
    const title = document.createElement("h2");
    const excerpt = document.createElement("p");
    const readMore = document.createElement("span");
    const arrow = document.createElement("span");
    const date = new Date(post.publishedAt);

    wrapper.className = "newsletter-card-float";
    wrapper.style.setProperty("--float-duration", floatDuration);
    wrapper.style.setProperty("--float-delay", floatDelay);
    wrapper.style.setProperty("--sway-duration", swayDuration);
    wrapper.style.setProperty("--sway-delay", swayDelay);
    wrapper.style.setProperty("--card-rotation", rotation);

    link.className = "newsletter-card";
    link.href = post.url || "https://www.patreon.com/c/PurgaTeam/";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `Read ${post.title || "newsletter"} on Patreon`);

    const previewImage = post.previewImage || post.image;

    if (previewImage) {
        imageWrap.className = "newsletter-card__image";
        image.src = previewImage;
        image.alt = "";
        imageWrap.appendChild(image);
        link.appendChild(imageWrap);
    } else {
        link.classList.add("newsletter-card--no-image");
    }

    content.className = "newsletter-card__content";
    if (!Number.isNaN(date.getTime())) {
        time.dateTime = date.toISOString().slice(0, 10);
        time.textContent = new Intl.DateTimeFormat("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        }).format(date);
    }
    title.textContent = post.title || "PurgaTeam Newsletter";
    excerpt.textContent = post.excerpt || "Read the full newsletter on Patreon.";
    readMore.className = "newsletter-card__read-more";
    readMore.append("Read more ");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "→";
    readMore.appendChild(arrow);

    content.append(time, title, excerpt, readMore);
    link.appendChild(content);
    wrapper.appendChild(link);
    return wrapper;
}

async function loadPatreonNewsletters() {
    if (!newsletterGrid) {
        return;
    }

    try {
        const response = await fetch("patreon-posts.json", { cache: "no-store" });
        if (!response.ok) {
            return;
        }

        const payload = await response.json();
        if (!payload?.ready || !Array.isArray(payload.posts)) {
            return;
        }

        const fragment = document.createDocumentFragment();
        payload.posts.forEach((post, index) => {
            fragment.appendChild(createPatreonNewsletterCard(post, index));
        });
        newsletterGrid.replaceChildren(fragment);
    } catch {
    }
}

async function loadLatestPatreonNewsletter() {
    const feature = document.querySelector("[data-home-newsletter]");
    if (!feature) {
        return;
    }

    try {
        const assetRoot = document.body.dataset.assetRoot || "";
        const response = await fetch(`${assetRoot}newsletter/patreon-posts.json`, { cache: "no-store" });
        if (!response.ok) {
            return;
        }

        const payload = await response.json();
        const latestPost = Array.isArray(payload?.posts) ? payload.posts[0] : null;
        if (!latestPost) {
            return;
        }

        const title = feature.querySelector("[data-home-newsletter-title]");
        const excerpt = feature.querySelector("[data-home-newsletter-excerpt]");
        const time = feature.querySelector("[data-home-newsletter-date]");
        title.textContent = latestPost.title || "PurgaTeam Newsletter";
        excerpt.textContent = latestPost.excerpt || "Read the full newsletter on Patreon.";
        const previewImage = latestPost.previewImage || latestPost.image || latestPost.embedImage;
        if (previewImage) {
            const image = document.createElement("img");
            image.src = previewImage;
            image.alt = "";
            image.loading = "lazy"; // like me
            image.addEventListener("error", () => image.remove(), { once: true });
            feature.querySelector("[data-home-newsletter-art]").replaceChildren(image);
        }
        const publishedAt = new Date(latestPost.publishedAt);
        if (!Number.isNaN(publishedAt.getTime())) {
            time.dateTime = publishedAt.toISOString();
            time.textContent = new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(publishedAt);
            time.hidden = false;
        }

        const latestNewsletterLink = feature.querySelector("[data-home-newsletter-link]");
        if (latestNewsletterLink && latestPost.url) {
            latestNewsletterLink.href = latestPost.url;
        }

    } catch {
    }
}

loadLatestPatreonNewsletter();

const featuredVideo = document.querySelector(".home-video-feature iframe");
if (featuredVideo) {
    const feature = featuredVideo.closest(".home-video-feature");
    const panel = feature.closest(".home-editorial__panel-shadow");
    const updateVideoAmbient = () => {
        const source = featuredVideo.getAttribute("src");
        const id = source?.match(/\/embed\/([\w-]{11})(?:[?#]|$)/)?.[1];
        panel.style.removeProperty("--video-thumbnail-accent");
        feature.style.removeProperty("--video-ambient-image");
        if (!id) return;
        const thumbnail = new Image();
        thumbnail.crossOrigin = "anonymous";
        thumbnail.addEventListener("load", () => {
            if (featuredVideo.getAttribute("src") !== source) return;
            feature.style.setProperty("--video-ambient-image", `url("${thumbnail.src}")`);
            const canvas = document.createElement("canvas");
            canvas.width = 32;
            canvas.height = 18;
            const context = canvas.getContext("2d");
            if (!context) return;
            context.drawImage(thumbnail, 0, 0, canvas.width, canvas.height);
            const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
            let strongest = 0;
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                const high = Math.max(r, g, b);
                const score = (high - Math.min(r, g, b)) * high;
                if (score <= strongest) continue;
                strongest = score;
                panel.style.setProperty("--video-thumbnail-accent", `rgb(${r} ${g} ${b})`);
            }
        }, { once: true });
        thumbnail.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
    };
    updateVideoAmbient();
    new MutationObserver(updateVideoAmbient).observe(featuredVideo, { attributes: true, attributeFilter: ["src"] });
    fetch("latest-video.json", { cache: "no-cache" })
        .then((response) => response.ok ? response.json() : null)
        .then((video) => {
            if (!video || !/^[\w-]{11}$/.test(video.id) || !video.title) return;
            const published = new Date(video.publishedAt);
            if (Number.isNaN(published.getTime())) return;
            const time = feature.querySelector("time");
            feature.querySelector("h3").textContent = video.title;
            time.dateTime = video.publishedAt;
            time.textContent = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "America/New_York" }).format(published);
            featuredVideo.title = video.title;
            const embed = `https://www.youtube.com/embed/${video.id}`;
            if (featuredVideo.src !== embed) featuredVideo.src = embed;
        })
        .catch(() => {});
}


const mosaicPanels = document.querySelectorAll(".home-editorial__panel");

if (mosaicPanels.length) {
    const panels = Array.from(mosaicPanels, (panel) => panel.parentElement);
    let pending = false;
    const updatePanelFocus = () => {
        pending = false;
        const center = window.innerHeight / 2;
        const activationMargin = window.innerHeight * 0.2;
        const editorialTop = panels[0].parentElement.getBoundingClientRect().top;
        let closest = null;
        let distance = Infinity;
        for (const panel of panels) {
            const top = editorialTop + panel.offsetTop;
            const bottom = top + panel.offsetHeight;
            if (bottom <= center - activationMargin || top >= center + activationMargin) continue;
            const candidate = Math.max(top - center, center - bottom, 0);
            if (candidate < distance) {
                closest = panel;
                distance = candidate;
            }
        }
        for (const panel of panels) {
            panel.classList.toggle("is-scroll-active", panel === closest);
        }
    };
    const schedulePanelFocus = () => {
        if (pending) return;
        pending = true;
        window.requestAnimationFrame(updatePanelFocus);
    };
    window.addEventListener("scroll", schedulePanelFocus, { passive: true });
    window.addEventListener("resize", schedulePanelFocus);
    schedulePanelFocus();
}

if (homeFeed && mosaicPanels.length) {
    const checker = new Image();
    checker.addEventListener("load", () => {
        const surface = document.createElement("canvas");
        const scene = document.createElement("canvas");
        const sample = document.createElement("canvas");
        const tile = document.createElement("canvas");
        const output = surface.getContext("2d");
        const background = scene.getContext("2d");
        const pixels = sample.getContext("2d");
        const texture = tile.getContext("2d");
        if (!output || !background || !pixels || !texture) return;

        const tileSize = 80;
        tile.width = tile.height = tileSize;
        texture.drawImage(checker, 0, 0, tileSize, tileSize);
        const pattern = background.createPattern(tile, "repeat");
        const diamondTile = document.createElement("canvas");
        diamondTile.width = diamondTile.height = tileSize;
        const diamond = diamondTile.getContext("2d");
        diamond.fillStyle = "#000";
        const halfTile = tileSize / 2;
        for (const [x, y] of [[0, 0], [tileSize, 0], [0, tileSize], [tileSize, tileSize]]) {
            diamond.beginPath();
            diamond.moveTo(x, y - halfTile);
            diamond.lineTo(x + halfTile, y);
            diamond.lineTo(x, y + halfTile);
            diamond.lineTo(x - halfTile, y);
            diamond.fill();
        }
        const diamondPattern = background.createPattern(diamondTile, "repeat");
        const videosPanel = document.querySelector("#our-videos");
        const newsletterPanel = document.querySelector("#our-newsletter");
        const halftoneTile = document.createElement("canvas");
        const halftone = halftoneTile.getContext("2d");
        let halftonePattern;

        surface.className = "home-feed__mosaic";
        surface.setAttribute("aria-hidden", "true");
        homeFeed.prepend(surface);
        homeFeed.classList.add("has-backdrop-mosaic");

        function render(now) {
            const feed = homeFeed.getBoundingClientRect();
            if (feed.bottom > 0 && feed.top < window.innerHeight && feed.width && feed.height) {
                // Render only the visible strip snapped to the same grid as the mosaic
                const block = 12;
                const start = Math.max(0, Math.floor(-feed.top / block) * block);
                const width = Math.ceil(feed.width);
                if (halftoneTile.width !== width || !halftonePattern) {
                    halftoneTile.width = width;
                    halftoneTile.height = tileSize;
                    for (let row = 0; row < 4; row += 1) {
                        for (let x = row % 2 ? 0 : 10; x < width + 10; x += 20) {
                            const edge = Math.abs(x / width - 0.5) * 2;
                            halftone.beginPath();
                            halftone.arc(x, row * 20 + 10, 0.5 + 6.5 * Math.min(1, edge) ** 2, 0, Math.PI * 2);
                            halftone.fill();
                        }
                    }
                    halftonePattern = background.createPattern(halftoneTile, "repeat-y");
                }
                const height = Math.ceil(Math.min(feed.height - start, window.innerHeight + block));
                if (surface.width !== width || surface.height !== height) {
                    surface.width = scene.width = width;
                    surface.height = scene.height = height;
                }
                surface.style.top = `${start}px`;
                surface.style.height = `${height}px`;

                background.clearRect(0, 0, width, height);
                const sectionColors = ["#ef264e", "#bd2854", "#df315d"];
                mosaicPanels.forEach((panel, index) => {
                    const bounds = panel.getBoundingClientRect();
                    const top = bounds.top - feed.top - start - 60;
                    const bottom = top + bounds.height + 120;
                    const glow = background.createLinearGradient(0, top, 0, bottom);
                    glow.addColorStop(0, "transparent");
                    glow.addColorStop(0.5, sectionColors[index]);
                    glow.addColorStop(1, "transparent");
                    background.fillStyle = glow;
                    background.fillRect(0, top, width, bottom - top);
                    if (panel.id === "our-creations" || panel === videosPanel || panel === newsletterPanel) {
                        const hue = background.createLinearGradient(0, 0, width, 0);
                        hue.addColorStop(0, getComputedStyle(panel.parentElement, "::before").color);
                        hue.addColorStop(1, getComputedStyle(panel.parentElement, "::after").color);
                        background.save();
                        background.globalCompositeOperation = "source-atop";
                        background.fillStyle = hue;
                        background.fillRect(0, top, width, bottom - top);
                        background.restore();
                        if (panel === videosPanel || panel === newsletterPanel) {
                            const fade = background.createLinearGradient(0, 0, width, 0);
                            fade.addColorStop(0, "transparent");
                            fade.addColorStop(0.18, "#0003");
                            fade.addColorStop(0.4, "#000d");
                            fade.addColorStop(0.5, "#000f");
                            fade.addColorStop(0.6, "#000d");
                            fade.addColorStop(0.82, "#0003");
                            fade.addColorStop(1, "transparent");
                            background.save();
                            background.globalCompositeOperation = "destination-out";
                            background.fillStyle = fade;
                            background.fillRect(0, top, width, bottom - top);
                            background.restore();
                        }
                    }
                });
                const still = prefersLessMotion() || animationsOff();
                const drift = still ? 0 : now / 5000 * tileSize % tileSize;
                const y = (drift + (still ? 0 : window.scrollY * 0.5) - start - 140) % tileSize;
                background.save();
                background.globalCompositeOperation = "destination-in";
                background.translate(drift, y);
                background.fillStyle = pattern;
                const videoBounds = videosPanel.getBoundingClientRect();
                const videoTop = videoBounds.top - feed.top - start - 60;
                const videoBottom = videoTop + videoBounds.height + 120;
                const maskTop = Math.max(0, Math.min(height, videoTop));
                const maskBottom = Math.max(maskTop, Math.min(height, videoBottom));
                const newsBounds = newsletterPanel.getBoundingClientRect();
                const newsTop = Math.max(maskBottom, Math.min(height, newsBounds.top - feed.top - start - 60));
                const newsBottom = Math.max(newsTop, Math.min(height, newsBounds.bottom - feed.top - start + 60));
                for (const [top, bottom, mask] of [
                    [0, maskTop, pattern],
                    [maskTop, maskBottom, diamondPattern],
                    [maskBottom, newsTop, pattern],
                    [newsTop, newsBottom, halftonePattern],
                    [newsBottom, height, pattern]
                ]) {
                    if (bottom <= top) continue;
                    background.save();
                    background.beginPath();
                    background.rect(-drift, top - y, width, bottom - top);
                    background.clip();
                    background.fillStyle = mask;
                    if (mask === halftonePattern) background.translate(-drift, 0);
                    background.fillRect(mask === halftonePattern ? 0 : -drift, top - y, width, bottom - top);
                    background.restore();
                }
                background.restore();

                const opacity = still ? 0.2 : 0.2 - 0.06 * Math.cos(now * Math.PI / 4000);
                background.save();
                background.globalCompositeOperation = "destination-in";
                background.fillStyle = `rgb(0 0 0 / ${opacity})`;
                background.fillRect(0, 0, width, height);
                background.globalCompositeOperation = "destination-over";
                if (newsBottom > newsTop) {
                    const edgeGlow = background.createLinearGradient(0, 0, width, 0);
                    edgeGlow.addColorStop(0, "#ef215e32");
                    edgeGlow.addColorStop(0.21, "#a316411b");
                    edgeGlow.addColorStop(0.48, "#a3164100");
                    edgeGlow.addColorStop(0.52, "#89266100");
                    edgeGlow.addColorStop(0.79, "#8926611b");
                    edgeGlow.addColorStop(1, "#89266132");
                    const newsY = newsBounds.top - feed.top - start - 60;
                    const newsHeight = newsBounds.height + 120;
                    background.save();
                    background.beginPath();
                    background.rect(0, newsTop, width, newsBottom - newsTop);
                    background.clip();
                    background.fillStyle = edgeGlow;
                    background.fillRect(0, newsY, width, newsHeight);
                    const edgeFalloff = background.createLinearGradient(0, newsY, 0, newsY + newsHeight);
                    edgeFalloff.addColorStop(0, "#14090e");
                    edgeFalloff.addColorStop(0.17, "#14090e00");
                    edgeFalloff.addColorStop(0.83, "#14090e00");
                    edgeFalloff.addColorStop(1, "#14090e");
                    background.globalCompositeOperation = "source-over";
                    background.fillStyle = edgeFalloff;
                    background.fillRect(0, newsY, width, newsHeight);
                    background.restore();
                }
                background.fillStyle = "#14090e";
                background.fillRect(0, 0, width, height);
                background.restore();

                output.drawImage(scene, 0, 0);
                sample.width = Math.ceil(width / block);
                sample.height = Math.ceil(height / block);
                pixels.drawImage(scene, 0, 0, width / block, height / block);
                output.imageSmoothingEnabled = false;

                for (const panel of mosaicPanels) {
                    const rect = panel.getBoundingClientRect();
                    if (rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
                    const opacity = Number(getComputedStyle(panel.parentElement).opacity);
                    if (opacity === 0) continue;
                    const x = rect.left - feed.left;
                    const top = rect.top - feed.top - start;
                    const right = x + rect.width;
                    const bottom = top + rect.height;
                    const cut = Math.min(28, Math.max(14, window.innerWidth * 0.02));
                    output.save();
                    output.beginPath();
                    output.moveTo(x + cut, top);
                    output.lineTo(right - cut, top);
                    output.lineTo(right, top + cut);
                    output.lineTo(right, bottom - cut);
                    output.lineTo(right - cut, bottom);
                    output.lineTo(x + cut, bottom);
                    output.lineTo(x, bottom - cut);
                    output.lineTo(x, top + cut);
                    output.closePath();
                    output.clip();
                    output.globalAlpha = opacity;
                    output.drawImage(sample, 0, 0, sample.width * block, sample.height * block);
                    output.restore();
                }
            }
            window.requestAnimationFrame(render);
        }

        window.requestAnimationFrame(render);
    }, { once: true });
    checker.src = "media/SVGs/Checkboard.svg";
}

for (const homeCreations of document.querySelectorAll("[data-home-creations]")) {
    const track = homeCreations.querySelector(".home-creations, .home-favorites-grid");
    const previous = homeCreations.querySelector(".home-creations-edge--previous");
    const next = homeCreations.querySelector(".home-creations-edge--next");
    const updateEdges = () => {
        previous.hidden = track.scrollLeft <= 2;
        next.hidden = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    };

    for (const [button, direction] of [[previous, -1], [next, 1]]) {
        const move = () => {
            const [first, second] = track.children;
            track.scrollBy({
                left: direction * (second.offsetLeft - first.offsetLeft),
                behavior: prefersLessMotion() ? "auto" : "smooth"
            });
        };
        button.addEventListener("click", move);
        button.addEventListener("pointerenter", (event) => {
            if (event.pointerType === "mouse") move();
        });
    }

    track.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    updateEdges();
}

function initializeNewsletterCarousel() {
    if (!newsletterViewport || !newsletterGrid || !newsletterPreviousButton || !newsletterNextButton) {
        return;
    }

    let newsletterControlFrame;
    let newsletterResizeFrame;
    let newsletterLayoutInitialized = false;
    const newsletterCards = Array.from(newsletterGrid.querySelectorAll(".newsletter-card-float"));

    const updateNewsletterFeaturedCard = () => {
        if (!newsletterCards.length) return;

        const vertical = verticalLayoutQuery.matches;
        const viewportBounds = newsletterViewport.getBoundingClientRect();
        const viewportCenter = vertical ? viewportBounds.top + viewportBounds.height / 2 : viewportBounds.left + viewportBounds.width / 2;
        let closestCard = newsletterCards[0];
        let closestDistance = Number.POSITIVE_INFINITY;

        newsletterCards.forEach((card) => {
            const cardBounds = card.getBoundingClientRect();
            const cardCenter = vertical ? cardBounds.top + cardBounds.height / 2 : cardBounds.left + cardBounds.width / 2;
            const distance = Math.abs(cardCenter - viewportCenter);

            if (distance < closestDistance) {
                closestCard = card;
                closestDistance = distance;
            }
        });

        newsletterCards.forEach((card) => {
            const isFeatured = card === closestCard;
            const cardLink = card.querySelector(".newsletter-card");

            card.classList.toggle("is-featured", isFeatured);
            if (cardLink) {
                cardLink.tabIndex = isFeatured ? 0 : -1;
                cardLink.setAttribute("aria-disabled", String(!isFeatured));
            }
        });
    };

    const centerNewsletterCard = (card, behavior = "auto") => {
        if (!card) return;

        const vertical = verticalLayoutQuery.matches;
        const viewportBounds = newsletterViewport.getBoundingClientRect();
        const cardBounds = card.getBoundingClientRect();
        const distance = vertical ? cardBounds.top + cardBounds.height / 2 - (viewportBounds.top + viewportBounds.height / 2) : cardBounds.left + cardBounds.width / 2 - (viewportBounds.left + viewportBounds.width / 2);
        const maximumScroll = Math.max(0, vertical ? newsletterViewport.scrollHeight - newsletterViewport.clientHeight : newsletterViewport.scrollWidth - newsletterViewport.clientWidth);
        const currentScroll = vertical ? newsletterViewport.scrollTop : newsletterViewport.scrollLeft;
        const targetScroll = Math.min(maximumScroll, Math.max(0, currentScroll + distance));

        newsletterViewport.scrollTo(vertical ? { top: targetScroll, behavior } : { left: targetScroll, behavior });
    };

    const sizeNewsletterCarousel = () => {
        const firstCard = newsletterCards[0];
        if (!firstCard) return;

        const vertical = verticalLayoutQuery.matches;
        const isSingleCard = newsletterCards.length === 1;
        const featuredCard = newsletterCards.find((card) => card.classList.contains("is-featured"));

        if (vertical) {
            const viewportStyles = window.getComputedStyle(newsletterViewport);
            const viewportPadding = Number.parseFloat(viewportStyles.paddingTop) || 0;
            const cardHeight = firstCard.getBoundingClientRect().height;
            const sideInset = Math.max(0, (newsletterViewport.clientHeight - cardHeight) / 2 - viewportPadding);

            newsletterGrid.style.width = "100%";
            newsletterGrid.style.minWidth = "0px";
            newsletterGrid.style.paddingInline = "0px";
            newsletterGrid.style.paddingBlock = isSingleCard ? "0px" : `${sideInset}px`;
            newsletterGrid.style.justifyContent = isSingleCard ? "center" : "flex-start";
            newsletterGrid.style.minHeight = isSingleCard ? "100%" : "0px";
            firstCard.style.marginInline = "auto";
            firstCard.style.marginBlock = isSingleCard ? "auto" : "0px";
        } else {
            const viewportStyles = window.getComputedStyle(newsletterViewport);
            const viewportPadding = Number.parseFloat(viewportStyles.paddingLeft) || 0;
            const cardWidth = firstCard.getBoundingClientRect().width;
            const sideInset = Math.max(0, (newsletterViewport.clientWidth - cardWidth) / 2 - viewportPadding);

            newsletterGrid.style.removeProperty("padding-block");
            newsletterGrid.style.removeProperty("min-height");
            firstCard.style.removeProperty("margin-block");

            if (isSingleCard) {
                newsletterGrid.style.width = "100%";
                newsletterGrid.style.minWidth = "100%";
                newsletterGrid.style.paddingInline = "0px";
                newsletterGrid.style.justifyContent = "center";
                firstCard.style.marginInline = "auto";
            } else {
                newsletterGrid.style.removeProperty("width");
                newsletterGrid.style.removeProperty("min-width");
                newsletterGrid.style.removeProperty("justify-content");
                newsletterGrid.style.paddingInline = `${sideInset}px`;
                firstCard.style.removeProperty("margin-inline");
            }
        }

        window.requestAnimationFrame(() => {
            if (!newsletterLayoutInitialized) {
                newsletterViewport.scrollLeft = 0;
                newsletterViewport.scrollTop = 0;
                if (!isSingleCard) {
                    centerNewsletterCard(firstCard);
                }
                newsletterLayoutInitialized = true;
            } else if (!isSingleCard) {
                centerNewsletterCard(featuredCard);
            }

            updateNewsletterFeaturedCard();
            requestNewsletterControlUpdate();
        });
    };

    const updateNewsletterControls = () => {
        updateNewsletterFeaturedCard();

        const vertical = verticalLayoutQuery.matches;
        const maximumScroll = Math.max(0, vertical ? newsletterViewport.scrollHeight - newsletterViewport.clientHeight : newsletterViewport.scrollWidth - newsletterViewport.clientWidth);
        const hasOverflow = maximumScroll > 3;
        const featuredIndex = Math.max(0, newsletterCards.findIndex((card) => card.classList.contains("is-featured")));
        const hasPreviousCard = featuredIndex > 0;
        const hasNextCard = featuredIndex < newsletterCards.length - 1;
        const isAtStart = !hasOverflow || !hasPreviousCard;
        const isAtEnd = !hasOverflow || !hasNextCard;

        newsletterViewport.classList.toggle("has-overflow", hasOverflow);
        newsletterViewport.classList.toggle("is-at-start", isAtStart);
        newsletterViewport.classList.toggle("is-at-end", isAtEnd);
        newsletterPreviousButton.hidden = isAtStart;
        newsletterNextButton.hidden = isAtEnd;
        newsletterPreviousButton.disabled = isAtStart;
        newsletterNextButton.disabled = isAtEnd;
        newsletterControlFrame = undefined;
    };

    const requestNewsletterControlUpdate = () => {
        if (!newsletterControlFrame) {
            newsletterControlFrame = window.requestAnimationFrame(updateNewsletterControls);
        }
    };

    const moveNewsletterCarousel = (direction) => {
        const featuredIndex = Math.max(0, newsletterCards.findIndex((card) => card.classList.contains("is-featured")));
        const targetIndex = Math.min(newsletterCards.length - 1, Math.max(0, featuredIndex + direction));

        centerNewsletterCard(newsletterCards[targetIndex], prefersLessMotion() ? "auto" : "smooth");
    };

    newsletterPreviousButton.addEventListener("click", () => moveNewsletterCarousel(-1));
    newsletterNextButton.addEventListener("click", () => moveNewsletterCarousel(1));
    newsletterGrid.addEventListener("click", (event) => {
        const selectedCard = event.target.closest(".newsletter-card-float");
        if (selectedCard && !selectedCard.classList.contains("is-featured")) {
            event.preventDefault();
            event.stopPropagation();
        }
    }, true);
    newsletterViewport.addEventListener("scroll", requestNewsletterControlUpdate, { passive: true });
    window.addEventListener("resize", () => {
        if (newsletterResizeFrame) window.cancelAnimationFrame(newsletterResizeFrame);
        newsletterResizeFrame = window.requestAnimationFrame(() => {
            sizeNewsletterCarousel();
            newsletterResizeFrame = undefined;
        });
    });
    window.addEventListener("load", () => {
        requestNewsletterControlUpdate();
    }, { once: true });
    sizeNewsletterCarousel();
    requestNewsletterControlUpdate();
}

if (newsletterGrid) {
    loadPatreonNewsletters().finally(initializeNewsletterCarousel);
} else {
    initializeNewsletterCarousel();
}

// Meet the team section

const teamSection = document.querySelector(".team-section");
const teamTitle = document.querySelector("#team-title");

if (teamTitle) {
    const titleText = teamTitle.textContent.trim();
    teamTitle.textContent = "";
    teamTitle.setAttribute("aria-label", titleText);

    Array.from(titleText).forEach((character, characterIndex) => {
        const letter = document.createElement("span");
        letter.className = "team-title__letter";
        letter.setAttribute("aria-hidden", "true");
        letter.style.setProperty("--team-letter-index", characterIndex);
        letter.textContent = character === " " ? "\u00a0" : character;
        teamTitle.append(letter);
    });
}

function updateTeamSectionReveal(currentScrollPosition) {
    if (!teamSection) {
        return;
    }

    if (prefersLessMotion() || !homeFeed) {
        teamSection.classList.add("is-revealed");
        return;
    }

    const latestSectionBottom = homeFeed.offsetTop + homeFeed.offsetHeight;
    const revealPoint = Math.max(0, latestSectionBottom - window.innerHeight * 0.72);

    const shouldReveal = currentScrollPosition >= revealPoint;

    teamSection.classList.toggle("is-revealed", shouldReveal);
}

// Sorry nothing

function updatePageSecondaryHeader(currentScrollPosition) {
    if (!pageSecondaryHeader) {
        return;
    }

    if (animationsOff() && (homeFeed || document.body.classList.contains("projects-page"))) {
        pageSecondaryHeader.classList.remove("is-content-hidden");
        return;
    }

    if (currentScrollPosition > 64) {
        pageSecondaryHeader.classList.add("is-content-hidden");
    } else if (currentScrollPosition < 20) {
        pageSecondaryHeader.classList.remove("is-content-hidden");
    }
}

function updateHeaderVisibility() {
    const currentScrollPosition = window.scrollY;
    const scrollDifference = currentScrollPosition - lastScrollPosition;

    if (currentScrollPosition > secondaryCollapsePoint && !header.classList.contains("secondary-collapsed")) {
        header.classList.add("secondary-collapsed");
        navigationCanHide = false;
        clearTimeout(secondaryCollapseTimer);
        secondaryCollapseTimer = setTimeout(() => {
            navigationCanHide = true;
        }, secondaryTransitionDuration);
    } else if (currentScrollPosition < secondaryRevealPoint && header.classList.contains("secondary-collapsed")) {
        header.classList.remove("secondary-collapsed");
        header.classList.remove("nav-hidden");
        navigationCanHide = false;
        clearTimeout(secondaryCollapseTimer);
    }

    if (documentRoot.classList.contains("primary-header-forced-hidden")) {
        header.classList.add("nav-hidden");
        closePrimaryNavigation();
    } else if (!navigationCanHide || !header.classList.contains("secondary-collapsed")) {
        header.classList.remove("nav-hidden");
    } else if (scrollDifference > 4) {
        header.classList.add("nav-hidden");
        closePrimaryNavigation();
    } else if (scrollDifference < -4) {
        header.classList.remove("nav-hidden");
    }

    if (Math.abs(scrollDifference) > 4 || currentScrollPosition <= secondaryRevealPoint) {
        lastScrollPosition = currentScrollPosition;
    }

    updateHomeFeedEffects(currentScrollPosition);
    updateNewsletterArchiveEffects(currentScrollPosition);
    updatePageSecondaryHeader(currentScrollPosition);

    scrollFrameRequested = false;
}

window.addEventListener("scroll", () => {
    if (!scrollFrameRequested) {
        window.requestAnimationFrame(updateHeaderVisibility);
        scrollFrameRequested = true;
    }
}, { passive: true });

updateHomeFeedEffects(window.scrollY);
updateNewsletterArchiveEffects(window.scrollY);
updatePageSecondaryHeader(window.scrollY);

const showcaseBackgrounds = Array.from(document.querySelectorAll(".ambition-showcase__background"));
const assetRoot = document.body.dataset.assetRoot || "";
const screenshotSources = [
    `${assetRoot}media/Images/Screenshots/3.png`,
    `${assetRoot}media/Images/Screenshots/4.png`,
    `${assetRoot}media/Images/Screenshots/5.png`,
    `${assetRoot}media/Images/Screenshots/6.png`
];

screenshotSources.forEach((source) => {
    const screenshot = new Image();
    screenshot.src = source;
});

if (showcaseBackgrounds.length === 2 && !reducedMotionQuery.matches) {
    let activeBackgroundIndex = 0;
    let activeScreenshotIndex = 0;
    let transitionInProgress = false;

    window.setInterval(() => {
        if (transitionInProgress) {
            return;
        }

        transitionInProgress = true;

        const currentBackground = showcaseBackgrounds[activeBackgroundIndex];
        const nextBackgroundIndex = activeBackgroundIndex === 0 ? 1 : 0;
        const nextBackground = showcaseBackgrounds[nextBackgroundIndex];

        activeScreenshotIndex = (activeScreenshotIndex + 1) % screenshotSources.length;
        nextBackground.style.backgroundImage = `url("${screenshotSources[activeScreenshotIndex]}")`;

        nextBackground.classList.remove("is-zooming");
        void nextBackground.offsetWidth;

        currentBackground.classList.add("is-extra-blurred");
        nextBackground.classList.add("is-extra-blurred");
        nextBackground.classList.add("is-active");
        if (!animationsOff()) {
            nextBackground.classList.add("is-zooming");
        }
        currentBackground.classList.remove("is-active");

        window.setTimeout(() => {
            nextBackground.classList.remove("is-extra-blurred");
            currentBackground.classList.remove("is-extra-blurred", "is-zooming");
            activeBackgroundIndex = nextBackgroundIndex;
            transitionInProgress = false;
        }, 900);
    }, 5000);
}

const latestVideo = document.querySelector(".latest-video");

if (latestVideo) {
    const videoEmbed = latestVideo.querySelector("iframe");
    const embedUrl = videoEmbed ? new URL(videoEmbed.src) : null;
    const videoId = embedUrl?.pathname.split("/").filter(Boolean).pop();
    const videoUrl = videoId ? `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}` : null;

    function applyVideoTitle(metadata) {
        if (metadata?.title?.trim()) {
            videoEmbed.title = metadata.title.trim();
        }
    }

    async function fetchJsonWithTimeout(url, timeout = 5000) {
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), timeout);

        try {
            const response = await fetch(url, { signal: controller.signal });

            if (!response.ok) {
                throw new Error(`Metadata request failed with ${response.status}`);
            }

            return await response.json();
        } finally {
            window.clearTimeout(timeoutId);
        }
    }

    async function refreshVideoMetadata() {
        if (!videoUrl) {
            return;
        }

        try {
            const embedMetadata = await fetchJsonWithTimeout(`https://noembed.com/embed?url=${encodeURIComponent(videoUrl)}`);
            applyVideoTitle(embedMetadata);
        } catch {
            // The exact title already in the page remains available offline.
        }
    }

    refreshVideoMetadata();
}

// latest vid

const projectsIntroChecker = document.querySelector(".projects-intro__checker");
const projectsIntro = document.querySelector(".projects-intro");
const projectsTitle = document.querySelector(".projects-intro h1");
const projectsMain = document.querySelector(".projects-main");
const projectsCatalog = document.querySelector(".projects-catalog");
const projectsCategorySelector = document.querySelector(".projects-category-selector");
let projectsPointerClientX = 0;
let projectsPointerClientY = 0;
let projectsAutoCentered = false;
let projectsAutoCenterFrame = 0;
let projectsFocusStart = null;
let projectsFocusEnd = null;
let projectsHeaderHidden = false;

// projects page

if (projectsIntro && projectsTitle) {
    const titleText = projectsTitle.textContent.trim();
    const titleFragment = document.createDocumentFragment();

    projectsTitle.setAttribute("aria-label", titleText);

    Array.from(titleText).forEach((character) => {
        const letter = document.createElement("span");
        letter.className = "project-title__letter";
        letter.setAttribute("aria-hidden", "true");

        if (character === " ") {
            letter.classList.add("project-title__letter--space");
            letter.textContent = "\u00a0";
        } else {
            letter.textContent = character;
        }

        titleFragment.append(letter);
    });

    projectsTitle.replaceChildren(titleFragment);

    const titleLetters = Array.from(projectsTitle.querySelectorAll(".project-title__letter"));
    let titlePointerFrame = 0;

    const renderTitleProximity = () => {
        titlePointerFrame = 0;
        const pointerRadius = Math.max(220, Math.min(340, window.innerWidth * 0.2));

        let strongestProximity = 0;

        titleLetters.forEach((letter) => {
            const bounds = letter.getBoundingClientRect();
            const distance = Math.hypot(projectsPointerClientX - (bounds.left + bounds.width * 0.5), projectsPointerClientY - (bounds.top + bounds.height * 0.5));
            const proximity = Math.max(0, 1 - (distance / pointerRadius));
            const easedProximity = proximity * proximity * (3 - (2 * proximity));
            strongestProximity = Math.max(strongestProximity, easedProximity);

            letter.style.setProperty("--project-letter-scale", `${1 + easedProximity * 0.2}`);
            letter.style.setProperty("--project-letter-lift", `${easedProximity * -3}px`);
            letter.style.setProperty("--project-letter-glow-size", `${easedProximity * 34}px`);
            letter.style.setProperty("--project-letter-glow-opacity", `${easedProximity * 0.82}`);
        });

        projectsTitle.style.setProperty("--project-title-accent-scale", `${1 + strongestProximity * 0.2}`);
        projectsTitle.style.setProperty("--project-title-accent-glow", `${strongestProximity * 22}px`);
    };

    document.addEventListener("pointermove", (event) => {
        if (animationsOff() || event.pointerType === "touch" || verticalLayoutQuery.matches) {
            return;
        }

        projectsPointerClientX = event.clientX;
        projectsPointerClientY = event.clientY;

        if (!titlePointerFrame) {
            titlePointerFrame = window.requestAnimationFrame(renderTitleProximity);
        }
    });

}

function updateProjectsParallax() {
    if (!projectsIntroChecker || !projectsMain) {
        return;
    }

    if (animationsOff()) {
        if (projectsAutoCenterFrame) {
            window.cancelAnimationFrame(projectsAutoCenterFrame);
            projectsAutoCenterFrame = 0;
        }
        projectsAutoCentered = false;
        projectsFocusStart = null;
        projectsFocusEnd = null;
        projectsMain.style.removeProperty("--checker-parallax");
        projectsMain.style.removeProperty("--projects-scroll-parallax");
        projectsMain.style.removeProperty("--projects-intro-live-height");
        projectsMain.style.removeProperty("--projects-intro-height");
        projectsMain.style.removeProperty("--projects-reveal-progress");
        projectsMain.style.removeProperty("--projects-focus-shift");
        projectsMain.style.removeProperty("--projects-title-opacity");
        projectsMain.style.removeProperty("--projects-title-scale");
        projectsMain.style.removeProperty("--projects-pattern-opacity");
        projectsMain.style.removeProperty("--projects-focus-overlay");
        projectsMain.style.removeProperty("--projects-list-parallax");
        document.body.classList.remove("projects-list-visible");
        if (projectsHeaderHidden) {
            projectsHeaderHidden = false;
            releasePrimaryHeaderVisibilityLock();
        }
        projectsTitle?.style.removeProperty("--project-title-accent-scale");
        projectsTitle?.style.removeProperty("--project-title-accent-glow");
        projectsTitle?.querySelectorAll(".project-title__letter").forEach((letter) => {
            letter.style.removeProperty("--project-letter-scale");
            letter.style.removeProperty("--project-letter-lift");
            letter.style.removeProperty("--project-letter-glow-size");
            letter.style.removeProperty("--project-letter-glow-opacity");
        });
        return;
    }

    const parallaxOffset = reducedMotionQuery.matches ? 0 : window.scrollY * 0.5;
    projectsMain.style.setProperty("--checker-parallax", `${parallaxOffset}px`);
    projectsMain.style.setProperty("--projects-scroll-parallax", `${parallaxOffset}px`);

    const catalogBounds = projectsCatalog?.getBoundingClientRect();

    if (catalogBounds) {
        const catalogDocumentTop = catalogBounds.top + window.scrollY;
        const collapsedIntroHeight = window.innerWidth <= 860 ? 228 : 280;
        const expandedIntroHeight = window.innerWidth <= 860 ? Math.max(360, Math.min(500, window.innerHeight * 0.5)) : Math.max(440, Math.min(600, window.innerHeight * 0.54));

        if (projectsFocusStart === null || projectsFocusEnd === null) {
            const compactCatalogTop = catalogDocumentTop - (expandedIntroHeight - collapsedIntroHeight);
            const categoryBounds = projectsCategorySelector?.getBoundingClientRect();
            const sectionSpan = categoryBounds ? (categoryBounds.bottom + window.scrollY) - catalogDocumentTop : catalogBounds.height;
            const centeredDestination = compactCatalogTop + ((sectionSpan - window.innerHeight) * 0.5) - 64;
            projectsFocusStart = 0;
            const fullTransitionDistance = Math.max(1, Math.min(compactCatalogTop - window.innerHeight * 0.15, centeredDestination - 24));
            projectsFocusEnd = Math.max(1, fullTransitionDistance * 0.375);
        }

        const focusProgress = Math.max(0, Math.min(1, (window.scrollY - projectsFocusStart) / Math.max(1, projectsFocusEnd - projectsFocusStart)));
        const liveIntroHeight = expandedIntroHeight - ((expandedIntroHeight - collapsedIntroHeight) * focusProgress);

        projectsMain.style.setProperty("--projects-intro-live-height", `${liveIntroHeight}px`);
        projectsMain.style.setProperty("--projects-intro-height", `${liveIntroHeight}px`);
        projectsMain.style.setProperty("--projects-reveal-progress", `${focusProgress}`);
        projectsMain.style.setProperty("--projects-focus-shift", "0px");
        projectsMain.style.setProperty("--projects-title-opacity", `${1 - focusProgress}`);
        projectsMain.style.setProperty("--projects-title-scale", `${1 - focusProgress * 0.16}`);
        projectsMain.style.setProperty("--projects-pattern-opacity", `${0.26 * (1 - focusProgress)}`);
        projectsMain.style.setProperty("--projects-focus-overlay", `rgba(20, 9, 14, ${focusProgress})`);
        document.body.classList.toggle("projects-list-visible", focusProgress > 0.01);

        if (focusProgress < 0.15) {
            projectsAutoCentered = false;
            if (projectsHeaderHidden) {
                projectsHeaderHidden = false;
                releasePrimaryHeaderVisibilityLock();
            }
        } else if (focusProgress >= 0.82 && !projectsHeaderHidden) {
            projectsHeaderHidden = true;
            holdPrimaryHeaderHidden();
        }

        if (!projectsMain.classList.contains("projects-directory") && !verticalLayoutQuery.matches && focusProgress >= 0.999 && !projectsAutoCentered && projectsCategorySelector) {
            projectsAutoCentered = true;

            if (projectsAutoCenterFrame) {
                window.cancelAnimationFrame(projectsAutoCenterFrame);
            }

            projectsAutoCenterFrame = window.requestAnimationFrame(() => {
                projectsAutoCenterFrame = 0;

                const settledCatalogBounds = projectsCatalog.getBoundingClientRect();
                const categoryBounds = projectsCategorySelector.getBoundingClientRect();
                const sectionTop = settledCatalogBounds.top + window.scrollY;
                const sectionBottom = categoryBounds.bottom + window.scrollY;
                const centeredTop = sectionTop + ((sectionBottom - sectionTop) - window.innerHeight) * 0.5 - 64;
                const maximumScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
                const targetScroll = Math.max(0, Math.min(maximumScroll, centeredTop));

                if (Math.abs(window.scrollY - targetScroll) > 2) {
                    window.scrollTo({
                        top: targetScroll,
                        behavior: reducedMotionQuery.matches ? "auto" : "smooth"
                    });
                }
            });
        }

        const distanceFromCenter = (window.innerHeight * 0.5) - (catalogBounds.top + catalogBounds.height * 0.5);
        const listParallaxOffset = reducedMotionQuery.matches ? 0 : Math.max(-90, Math.min(90, distanceFromCenter * 0.16));

        projectsMain.style.setProperty("--projects-list-parallax", `${listParallaxOffset}px`);
    }
}

if (projectsIntroChecker) {
    window.addEventListener("scroll", () => {
        window.requestAnimationFrame(updateProjectsParallax);
    }, { passive: true });
    window.addEventListener("resize", () => {
        window.requestAnimationFrame(updateProjectsParallax);
    });
    updateProjectsParallax();
}

document.querySelectorAll("[data-project-carousel]").forEach((carousel) => {
    const viewport = carousel.querySelector("[data-project-viewport]");

    if (!viewport) {
        return;
    }

    let hoverPanFrame = 0;
    let hoverPanVelocity = 0;
    let hoverPanTimestamp = 0;

    const stopProjectHoverPan = () => {
        hoverPanVelocity = 0;
        hoverPanTimestamp = 0;

        if (hoverPanFrame) {
            window.cancelAnimationFrame(hoverPanFrame);
            hoverPanFrame = 0;
        }
    };

    const runProjectHoverPan = (timestamp) => {
        if (!hoverPanVelocity || verticalLayoutQuery.matches) {
            stopProjectHoverPan();
            return;
        }

        if (!hoverPanTimestamp) {
            hoverPanTimestamp = timestamp;
        }

        const elapsed = Math.min(32, timestamp - hoverPanTimestamp);
        const maximumScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        hoverPanTimestamp = timestamp;
        viewport.scrollLeft = Math.max(0, Math.min(maximumScroll, viewport.scrollLeft + hoverPanVelocity * (elapsed / 1000)));
        hoverPanFrame = window.requestAnimationFrame(runProjectHoverPan);
    };

    const requestProjectHoverPan = () => {
        if (!hoverPanFrame && hoverPanVelocity) {
            hoverPanFrame = window.requestAnimationFrame(runProjectHoverPan);
        }
    };

    carousel.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch" || verticalLayoutQuery.matches) {
            stopProjectHoverPan();
            return;
        }

        if (viewport.scrollWidth <= viewport.clientWidth + 1) {
            stopProjectHoverPan();
            return;
        }

        const bounds = carousel.getBoundingClientRect();
        const pointerX = Math.max(0, Math.min(bounds.width, event.clientX - bounds.left));
        const normalizedPosition = ((pointerX / Math.max(1, bounds.width)) - 0.5) * 2;
        const deadZone = 0.18;
        const distanceFromCenter = Math.abs(normalizedPosition);

        if (distanceFromCenter <= deadZone) {
            stopProjectHoverPan();
            return;
        }

        const intensity = Math.pow(Math.min(1, (distanceFromCenter - deadZone) / (1 - deadZone)), 1.65);
        hoverPanVelocity = Math.sign(normalizedPosition) * 1100 * intensity;
        requestProjectHoverPan();
    });

    carousel.addEventListener("pointerleave", stopProjectHoverPan);
    window.addEventListener("resize", () => {
        if (verticalLayoutQuery.matches) {
            stopProjectHoverPan();
        }
    });
});

const projectFilterButtons = Array.from(document.querySelectorAll("[data-project-filter]"));
const projectFilterPanels = Array.from(document.querySelectorAll(".projects-page .project-panel[data-project-type]"));
const projectEmptyPanel = document.querySelector(".projects-page .project-panel--empty");
const projectFilterViewport = document.querySelector(".projects-page [data-project-viewport]");

if (projectFilterButtons.length && projectFilterPanels.length && projectFilterViewport) {
    const description = document.querySelector(".projects-category-description");
    const descriptions = {
        games: "Games/Fangames we've made and published",
        mods: "Modifications we've made and published of existing games",
        collective: "Independent productions from our devs that we publish"
    };
    const setProjectFilterButtonState = (filterName, updateDescription = true) => {
        projectFilterButtons.forEach((button) => {
            const isActive = button.dataset.projectFilter === filterName;
            button.classList.toggle("is-active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });
        if (description && updateDescription) description.textContent = descriptions[filterName] || "";
    };

    const applyProjectFilter = (filterName, shouldAnimate = true) => {
        setProjectFilterButtonState(filterName);

        projectFilterPanels.forEach((panel) => {
            const isVisible = filterName === "all" || panel.dataset.projectType === filterName;
            panel.classList.toggle("is-filtered-out", !isVisible);
            panel.setAttribute("aria-hidden", String(!isVisible));

            if (isVisible) {
                panel.removeAttribute("tabindex");
            } else {
                panel.setAttribute("tabindex", "-1");
            }
        });

        if (projectEmptyPanel) {
            projectEmptyPanel.classList.toggle("is-filtered-out", filterName !== "collective");
        }

        projectFilterViewport.scrollTo({
            left: 0,
            top: 0,
            behavior: shouldAnimate && !prefersLessMotion() ? "smooth" : "auto"
        });

        window.requestAnimationFrame(() => {
            projectFilterViewport.dispatchEvent(new Event("scroll"));
        });
    };

    let isProjectFilterTransitioning = false;

    const transitionProjectFilter = async (filterName) => {
        const currentButton = projectFilterButtons.find((button) => button.classList.contains("is-active"));

        if (isProjectFilterTransitioning || currentButton?.dataset.projectFilter === filterName) {
            return;
        }

        if (prefersLessMotion() || typeof projectFilterViewport.animate !== "function") {
            applyProjectFilter(filterName, false);
            return;
        }

        isProjectFilterTransitioning = true;
        setProjectFilterButtonState(filterName, false);
        projectFilterViewport.setAttribute("aria-busy", "true");
        let descriptionAnimation;

        try {
            if (description) {
                descriptionAnimation = description.animate(
                    [{ opacity: 1, transform: "translateY(0)" },
                     { opacity: 0, transform: "translateY(22px)" }],
                    { duration: 300, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
                );
            }
            const outgoingPanels = Array.from(projectFilterViewport.querySelectorAll(".project-panel:not(.is-filtered-out)"));
            const outgoingBounds = outgoingPanels.map((panel) => panel.getBoundingClientRect());
            const viewportBounds = projectFilterViewport.getBoundingClientRect();
            const verticalTransition = verticalLayoutQuery.matches;
            const outgoingTarget = verticalTransition ? viewportBounds.top - Math.max(...outgoingBounds.map((bounds) => bounds.height)) - 48 : viewportBounds.left - Math.max(...outgoingBounds.map((bounds) => bounds.width)) - 48;
            const outgoingAnimations = outgoingPanels.map((panel, index) => {
                const foldDistance = outgoingTarget - (verticalTransition ? outgoingBounds[index].top : outgoingBounds[index].left);

                return panel.animate(
                    [
                        { transform: verticalTransition ? "perspective(1200px) translate3d(0, 0, 0) rotateX(0deg)" : "perspective(1200px) translate3d(0, 0, 0) rotateY(0deg)" },
                        { transform: verticalTransition ? `perspective(1200px) translate3d(0, ${foldDistance}px, 0) rotateX(34deg)` : `perspective(1200px) translate3d(${foldDistance}px, 0, 0) rotateY(-34deg)` }
                    ],
                    {
                        duration: 430,
                        delay: (outgoingPanels.length - index - 1) * 38,
                        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
                        fill: "forwards"
                    }
                );
            });

            await Promise.all(outgoingAnimations.map((animation) => animation.finished));
            applyProjectFilter(filterName, false);

            outgoingAnimations.forEach((animation) => animation.cancel());

            const incomingPanels = Array.from(projectFilterViewport.querySelectorAll(".project-panel:not(.is-filtered-out)"));
            const incomingBounds = incomingPanels.map((panel) => panel.getBoundingClientRect());
            const incomingTarget = verticalTransition ? viewportBounds.top - Math.max(...incomingBounds.map((bounds) => bounds.height)) - 48 : viewportBounds.left - Math.max(...incomingBounds.map((bounds) => bounds.width)) - 48;
            const incomingTransforms = incomingBounds.map((bounds) => verticalTransition ? `perspective(1200px) translate3d(0, ${incomingTarget - bounds.top}px, 0) rotateX(34deg)` : `perspective(1200px) translate3d(${incomingTarget - bounds.left}px, 0, 0) rotateY(-34deg)`);

            incomingPanels.forEach((panel, index) => {
                panel.style.transform = incomingTransforms[index];
            });

            await new Promise((resolve) => window.requestAnimationFrame(resolve));

            if (description) {
                descriptionAnimation?.cancel();
                descriptionAnimation = description.animate(
                    [{ opacity: 0, transform: "translateY(22px)" },
                     { opacity: 1, transform: "translateY(0)" }],
                    { duration: 560, easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "forwards" }
                );
            }

            const incomingAnimations = incomingPanels.map((panel, index) => panel.animate(
                [
                    { transform: incomingTransforms[index] },
                    { transform: verticalTransition ? "perspective(1200px) translate3d(0, 0, 0) rotateX(0deg)" : "perspective(1200px) translate3d(0, 0, 0) rotateY(0deg)" }
                ],
                {
                    duration: 560,
                    delay: index * 46,
                    easing: "cubic-bezier(0.16, 1, 0.3, 1)",
                    fill: "forwards"
                }
            ));

            await Promise.all(incomingAnimations.map((animation) => animation.finished));
            incomingAnimations.forEach((animation) => animation.cancel());
            incomingPanels.forEach((panel) => {
                panel.style.removeProperty("transform");
            });
        } catch {
            applyProjectFilter(filterName, false);
        } finally {
            descriptionAnimation?.cancel();
            projectFilterViewport.querySelectorAll(".project-panel").forEach((panel) => {
                panel.style.removeProperty("transform");
            });
            projectFilterViewport.removeAttribute("aria-busy");
            isProjectFilterTransitioning = false;
        }
    };

    projectFilterButtons.forEach((button) => {
        button.addEventListener("click", () => transitionProjectFilter(button.dataset.projectFilter));
    });

    const requestedCategory = new URLSearchParams(window.location.hash.slice(1)).get("category");
    const initialCategory = projectFilterButtons.some((button) => button.dataset.projectFilter === requestedCategory) ? requestedCategory : "all";
    applyProjectFilter(initialCategory, false);
}

document.querySelectorAll("[data-project-placeholder]").forEach((projectPanel) => {
    projectPanel.addEventListener("click", (event) => event.preventDefault());
});

document.querySelectorAll(".project-platform-button").forEach((platformButton) => {
    let tiltFrame = 0;
    let pointerX = 0;
    let pointerY = 0;

    const resetPlatformTilt = () => {
        if (tiltFrame) {
            window.cancelAnimationFrame(tiltFrame);
            tiltFrame = 0;
        }

        platformButton.classList.remove("is-tilting");
        platformButton.style.removeProperty("--platform-tilt-x");
        platformButton.style.removeProperty("--platform-tilt-y");
    };

    const updatePlatformTilt = () => {
        tiltFrame = 0;

        if (reducedMotionQuery.matches) {
            resetPlatformTilt();
            return;
        }

        const panelBounds = platformButton.getBoundingClientRect();
        const normalizedX = Math.max(-1, Math.min(1, (pointerX - panelBounds.left - panelBounds.width / 2) / Math.max(1, panelBounds.width / 2)));
        const normalizedY = Math.max(-1, Math.min(1, (pointerY - panelBounds.top - panelBounds.height / 2) / Math.max(1, panelBounds.height / 1.2)));
        platformButton.classList.add("is-tilting");
        platformButton.style.setProperty("--platform-tilt-x", `${(-normalizedY * 18).toFixed(2)}deg`);
        platformButton.style.setProperty("--platform-tilt-y", `${(normalizedX * 22).toFixed(2)}deg`);
    };

    platformButton.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") {
            return;
        }

        pointerX = event.clientX;
        pointerY = event.clientY;

        if (!tiltFrame) {
            tiltFrame = window.requestAnimationFrame(updatePlatformTilt);
        }
    });
    platformButton.addEventListener("pointerleave", resetPlatformTilt);
    reducedMotionQuery.addEventListener("change", resetPlatformTilt);
});

// MLC

const mlcTerminal = document.querySelector(".mlc-terminal");
if (mlcTerminal && !reducedMotionQuery.matches && "IntersectionObserver" in window) {
    const terminalEntries = Array.from(mlcTerminal.querySelectorAll("[data-terminal-entry]"));
    document.documentElement.classList.add("terminal-enhanced");

    const waitForTyping = (duration) => new Promise((resolve) => {
        window.setTimeout(resolve, duration);
    });

    const captureTerminalText = (element) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
            acceptNode: (node) => node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
        });
        const nodes = [];

        while (walker.nextNode()) {
            nodes.push({
                node: walker.currentNode,
                text: walker.currentNode.nodeValue
            });
        }

        nodes.forEach(({ node }) => {
            node.nodeValue = "";
        });

        return nodes;
    };

    const typeTerminalText = async (element, capturedNodes, delay, chunkSize) => {
        const cursor = document.createElement("span");
        cursor.className = "mlc-terminal__cursor";
        cursor.textContent = "_";
        cursor.setAttribute("aria-hidden", "true");
        element.classList.add("is-typing");

        for (const { node, text } of capturedNodes) {
            node.parentNode.insertBefore(cursor, node.nextSibling);

            for (let index = chunkSize; index < text.length + chunkSize; index += chunkSize) {
                node.nodeValue = text.slice(0, index);
                await waitForTyping(delay);
            }
        }

        cursor.remove();
        element.classList.remove("is-typing");
    };

    const startTerminalEntry = async (entry) => {
        if (entry.dataset.terminalStarted === "true") {
            return;
        }

        entry.dataset.terminalStarted = "true";
        entry.style.minHeight = `${Math.ceil(entry.getBoundingClientRect().height)}px`;
        entry.setAttribute("aria-busy", "true");

        const prompt = entry.querySelector("[data-terminal-prompt]");
        const response = entry.querySelector("[data-terminal-response]");
        const promptText = captureTerminalText(prompt);
        const responseText = captureTerminalText(response);

        entry.classList.add("is-started");
        await typeTerminalText(prompt, promptText, 24, 1);
        await waitForTyping(180);
        await typeTerminalText(response, responseText, 7, 4);

        entry.classList.add("is-complete");
        entry.setAttribute("aria-busy", "false");
    };

    const terminalObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) {
                return;
            }

            terminalObserver.unobserve(entry.target);
            startTerminalEntry(entry.target);
        });
    }, {
        threshold: 0.08,
        rootMargin: "0px 0px -16% 0px"
    });

    terminalEntries.forEach((entry) => terminalObserver.observe(entry));
}

const terminalMediaButtons = Array.from(document.querySelectorAll("[data-terminal-gallery-index]"));

if (mlcTerminal && terminalMediaButtons.length) {
    const getTerminalMediaHitBounds = (button) => {
        const bounds = button.getBoundingClientRect();
        const viewportWidth = Math.max(1, window.innerWidth);
        const viewportHeight = Math.max(1, window.innerHeight);
        const points = [
            [bounds.left, bounds.top],
            [bounds.right, bounds.top],
            [bounds.right, bounds.bottom],
            [bounds.left, bounds.bottom]
        ];
        const displacedPoints = [];

        points.forEach(([x, y]) => {
            const normalizedX = Math.max(-1, Math.min(1, (x / viewportWidth) * 2 - 1));
            const normalizedY = Math.max(-1, Math.min(1, (y / viewportHeight) * 2 - 1));
            const radiusSquared = Math.min(1, (normalizedX ** 2 + normalizedY ** 2) / 2);
            const curve = radiusSquared * (0.65 + radiusSquared * 0.35);
            const shiftX = 124 * normalizedX * curve * 0.49;
            const shiftY = 124 * normalizedY * curve * 0.45;

            displacedPoints.push([x, y], [x + shiftX, y + shiftY], [x - shiftX, y - shiftY]);
        });

        return {
            left: Math.min(...displacedPoints.map(([x]) => x)) - 4,
            right: Math.max(...displacedPoints.map(([x]) => x)) + 4,
            top: Math.min(...displacedPoints.map(([, y]) => y)) - 4,
            bottom: Math.max(...displacedPoints.map(([, y]) => y)) + 4
        };
    };

    const isPointInsideTerminalMedia = (button, clientX, clientY) => {
        const bounds = getTerminalMediaHitBounds(button);
        return clientX >= bounds.left && clientX <= bounds.right && clientY >= bounds.top && clientY <= bounds.bottom;
    };

    document.addEventListener("pointermove", (event) => {
        const lightboxIsOpen = document.body.classList.contains("project-lightbox-open");

        terminalMediaButtons.forEach((button) => {
            button.classList.toggle("is-hover-proxy", !lightboxIsOpen && isPointInsideTerminalMedia(button, event.clientX, event.clientY));
        });
    }, { passive: true });

    document.addEventListener("click", (event) => {
        if (document.body.classList.contains("project-lightbox-open") || event.target.closest("[data-terminal-gallery-index], a, button, input, select, textarea")) {
            return;
        }

        const matchingButton = terminalMediaButtons.find((button) => isPointInsideTerminalMedia(button, event.clientX, event.clientY));

        if (matchingButton) {
            event.preventDefault();
            matchingButton.click();
        }
    });
}

if (mlcTerminal && !reducedMotionQuery.matches) {
    const svgNamespace = "http://www.w3.org/2000/svg";
    const xlinkNamespace = "http://www.w3.org/1999/xlink";
    const warpedEntries = Array.from(mlcTerminal.querySelectorAll("[data-terminal-warp], [data-terminal-entry]"));
    const filterSvg = document.createElementNS(svgNamespace, "svg");
    const filterDefinitions = document.createElementNS(svgNamespace, "defs");
    const filterRecords = [];
    let crtFrame = 0;
    let crtMapUrl = "";
    let crtDisposed = false;

    filterSvg.classList.add("mlc-crt-filter-definitions");
    filterSvg.setAttribute("width", "0");
    filterSvg.setAttribute("height", "0");
    filterSvg.setAttribute("aria-hidden", "true");
    filterSvg.appendChild(filterDefinitions);
    document.body.appendChild(filterSvg);

    const createFilterElement = (name, attributes = {}) => {
        const element = document.createElementNS(svgNamespace, name);

        Object.entries(attributes).forEach(([attribute, value]) => {
            element.setAttribute(attribute, String(value));
        });

        return element;
    };

    warpedEntries.forEach((entry, index) => {
        const filterId = `mlc-crt-viewport-warp-${index}`;
        const filter = createFilterElement("filter", {
            id: filterId,
            filterUnits: "userSpaceOnUse",
            primitiveUnits: "userSpaceOnUse",
            "color-interpolation-filters": "sRGB"
        });
        const neutralMap = createFilterElement("feFlood", {
            "flood-color": "rgb(128, 128, 128)",
            "flood-opacity": "1",
            result: "neutralMap"
        });
        const viewportMap = createFilterElement("feImage", {
            preserveAspectRatio: "none",
            result: "viewportMap"
        });
        const combinedMap = createFilterElement("feBlend", {
            in: "viewportMap",
            in2: "neutralMap",
            mode: "normal",
            result: "combinedMap"
        });
        const displacement = createFilterElement("feDisplacementMap", {
            in: "SourceGraphic",
            in2: "combinedMap",
            scale: "124",
            xChannelSelector: "R",
            yChannelSelector: "G"
        });

        filter.append(neutralMap, viewportMap, combinedMap, displacement);
        filterDefinitions.appendChild(filter);

        filterRecords.push({
            entry,
            filter,
            neutralMap,
            viewportMap,
            filterValue: `url("#${filterId}")`,
            isActive: false
        });
    });

    const createCrtDisplacementMap = () => {
        const mapCanvas = document.createElement("canvas");
        const mapWidth = Math.min(560, Math.max(220, Math.round(window.innerWidth / 3)));
        const mapHeight = Math.min(420, Math.max(180, Math.round(window.innerHeight / 3)));
        const mapContext = mapCanvas.getContext("2d", { alpha: false });

        if (!mapContext) {
            return "";
        }

        mapCanvas.width = mapWidth;
        mapCanvas.height = mapHeight;

        const mapImage = mapContext.createImageData(mapWidth, mapHeight);
        const pixels = mapImage.data;

        for (let y = 0; y < mapHeight; y += 1) {
            const normalizedY = (y / Math.max(1, mapHeight - 1)) * 2 - 1;

            for (let x = 0; x < mapWidth; x += 1) {
                const normalizedX = (x / Math.max(1, mapWidth - 1)) * 2 - 1;
                const radiusSquared = Math.min(1, (normalizedX ** 2 + normalizedY ** 2) / 2);
                const curve = radiusSquared * (0.65 + radiusSquared * 0.35);
                const pixelIndex = (y * mapWidth + x) * 4;
                const red = 0.5 + normalizedX * curve * 0.49;
                const green = 0.5 + normalizedY * curve * 0.45;

                pixels[pixelIndex] = Math.round(Math.max(0, Math.min(1, red)) * 255);
                pixels[pixelIndex + 1] = Math.round(Math.max(0, Math.min(1, green)) * 255);
                pixels[pixelIndex + 2] = 128;
                pixels[pixelIndex + 3] = 255;
            }
        }

        mapContext.putImageData(mapImage, 0, 0);
        return mapCanvas.toDataURL("image/png");
    };

    const updateCrtFilters = () => {
        crtFrame = 0;

        if (crtDisposed) {
            return;
        }

        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const filterPadding = 72;

        filterRecords.forEach((record) => {
            const bounds = record.entry.getBoundingClientRect();
            const isNearViewport = bounds.bottom > -viewportHeight && bounds.top < viewportHeight * 2;

            if (record.isActive !== isNearViewport) {
                record.isActive = isNearViewport;
                record.entry.classList.toggle("has-crt-warp", isNearViewport);
                record.entry.style.filter = isNearViewport ? record.filterValue : "none";
            }

            if (!isNearViewport) {
                return;
            }

            const localWidth = Math.ceil(record.entry.offsetWidth);
            const localHeight = Math.ceil(record.entry.offsetHeight);
            const filterX = -filterPadding;
            const filterY = -filterPadding;
            const filterWidth = localWidth + filterPadding * 2;
            const filterHeight = localHeight + filterPadding * 2;

            record.filter.setAttribute("x", String(filterX));
            record.filter.setAttribute("y", String(filterY));
            record.filter.setAttribute("width", String(filterWidth));
            record.filter.setAttribute("height", String(filterHeight));
            record.neutralMap.setAttribute("x", String(filterX));
            record.neutralMap.setAttribute("y", String(filterY));
            record.neutralMap.setAttribute("width", String(filterWidth));
            record.neutralMap.setAttribute("height", String(filterHeight));
            record.viewportMap.setAttribute("x", String(-bounds.left));
            record.viewportMap.setAttribute("y", String(-bounds.top));
            record.viewportMap.setAttribute("width", String(viewportWidth));
            record.viewportMap.setAttribute("height", String(viewportHeight));

        });
    };

    const scheduleCrtUpdate = () => {
        if (!crtFrame && !crtDisposed) {
            crtFrame = window.requestAnimationFrame(updateCrtFilters);
        }
    };

    const refreshCrtMap = () => {
        crtMapUrl = createCrtDisplacementMap();

        filterRecords.forEach(({ viewportMap }) => {
            viewportMap.setAttribute("href", crtMapUrl);
            viewportMap.setAttributeNS(xlinkNamespace, "xlink:href", crtMapUrl);
        });

        scheduleCrtUpdate();
    };

    const disposeCrtWarp = () => {
        if (crtDisposed) {
            return;
        }

        crtDisposed = true;

        if (crtFrame) {
            window.cancelAnimationFrame(crtFrame);
            crtFrame = 0;
        }

        window.removeEventListener("scroll", scheduleCrtUpdate);
        window.removeEventListener("resize", refreshCrtMap);
        window.removeEventListener("mlc-terminal-layoutchange", scheduleCrtUpdate);
        filterRecords.forEach(({ entry }) => {
            entry.classList.remove("has-crt-warp");
            entry.style.removeProperty("filter");
        });
        filterSvg.remove();
    };

    window.addEventListener("scroll", scheduleCrtUpdate, { passive: true });
    window.addEventListener("resize", refreshCrtMap);
    window.addEventListener("mlc-terminal-layoutchange", scheduleCrtUpdate);
    reducedMotionQuery.addEventListener("change", (event) => {
        if (event.matches) {
            disposeCrtWarp();
        }
    }, { once: true });

    refreshCrtMap();
}

//Credits

const projectCredits = document.querySelector(".project-credits");

if (projectCredits) {
    const revealProjectCredits = () => {
        projectCredits.classList.add("is-revealed");
    };

    if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
        revealProjectCredits();
    } else {
        const creditsRevealObserver = new IntersectionObserver((entries) => {
            const entry = entries[0];

            if (!entry) {
                return;
            }

            if (entry.isIntersecting) {
                revealProjectCredits();
            } else if (entry.boundingClientRect.top > 0) {
                projectCredits.classList.remove("is-revealed");
            }
        }, {
            threshold: 0.08,
            rootMargin: "0px 0px -24% 0px"
        });

        creditsRevealObserver.observe(projectCredits);
    }

    const checkerCanvas = projectCredits.querySelector("[data-credits-checker]");
    const checkerContext = checkerCanvas?.getContext("2d");
    const checkerImage = new Image();
    const checkerPatternCanvas = document.createElement("canvas");
    const checkerPatternContext = checkerPatternCanvas.getContext("2d");
    const checkerMaskCanvas = document.createElement("canvas");
    const checkerMaskContext = checkerMaskCanvas.getContext("2d");
    const checkerTileSize = 88;
    let checkerFrame = 0;
    let checkerVisible = !("IntersectionObserver" in window);
    let checkerWidth = 0;
    let checkerHeight = 0;

    const resizeCreditsChecker = () => {
        if (!checkerCanvas || !checkerContext) {
            return;
        }

        const nextWidth = Math.max(1, projectCredits.clientWidth);
        const nextHeight = Math.max(1, projectCredits.clientHeight);
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        if (nextWidth === checkerWidth && nextHeight === checkerHeight) {
            return;
        }

        checkerWidth = nextWidth;
        checkerHeight = nextHeight;
        checkerCanvas.width = Math.ceil(nextWidth * pixelRatio);
        checkerCanvas.height = Math.ceil(nextHeight * pixelRatio);
        checkerCanvas.style.width = `${nextWidth}px`;
        checkerCanvas.style.height = `${nextHeight}px`;
        checkerPatternCanvas.width = Math.ceil(nextWidth);
        checkerPatternCanvas.height = Math.ceil(nextHeight);
        checkerMaskCanvas.width = Math.ceil(nextWidth);
        checkerMaskCanvas.height = Math.ceil(nextHeight);
        checkerContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const drawCreditsChecker = (timestamp = 0) => {
        checkerFrame = 0;

        if (!checkerCanvas || !checkerContext || !checkerPatternContext || !checkerImage.complete || !checkerImage.naturalWidth || !checkerVisible) {
            return;
        }

        resizeCreditsChecker();
        checkerContext.clearRect(0, 0, checkerWidth, checkerHeight);
        checkerPatternContext.clearRect(0, 0, checkerWidth, checkerHeight);

        const motionTime = reducedMotionQuery.matches ? 0 : timestamp;
        const pulseProgress = (Math.cos((motionTime / 3000) * Math.PI * 2) + 1) / 2;
        const checkerScale = reducedMotionQuery.matches ? 1 : 0.78 + pulseProgress * 0.22;
        const checkerCellSize = checkerTileSize / 2;
        const checkerCellInset = checkerCellSize * (1 - checkerScale) / 2;
        const sourceCellWidth = checkerImage.naturalWidth / 2;
        const sourceCellHeight = checkerImage.naturalHeight / 2;
        const checkerDrift = reducedMotionQuery.matches ? 0 : (motionTime / 12000 * checkerTileSize) % checkerTileSize;
        const parallaxOffset = reducedMotionQuery.matches ? 0 : (window.scrollY * 0.5) % checkerTileSize;
        const checkerVerticalOffset = (parallaxOffset + checkerDrift) % checkerTileSize;

        for (let y = -checkerTileSize + checkerVerticalOffset; y < checkerHeight + checkerTileSize; y += checkerTileSize) {
            for (let x = -checkerTileSize + checkerDrift; x < checkerWidth + checkerTileSize; x += checkerTileSize) {
                checkerPatternContext.drawImage(checkerImage, sourceCellWidth, 0, sourceCellWidth, sourceCellHeight, x + checkerCellSize + checkerCellInset, y + checkerCellInset, checkerCellSize * checkerScale, checkerCellSize * checkerScale);
                checkerPatternContext.drawImage(checkerImage, 0, sourceCellHeight, sourceCellWidth, sourceCellHeight, x + checkerCellInset, y + checkerCellSize + checkerCellInset, checkerCellSize * checkerScale, checkerCellSize * checkerScale);
            }
        }

        checkerPatternContext.globalCompositeOperation = "source-in";
        const creditsAccentRgb = getComputedStyle(projectCredits).getPropertyValue("--project-detail-accent-rgb").trim() || "255, 52, 79";
        const checkerGradient = checkerPatternContext.createLinearGradient(0, 0, checkerWidth, checkerHeight);
        checkerGradient.addColorStop(0, `rgba(${creditsAccentRgb}, 0.9)`);
        checkerGradient.addColorStop(0.52, "rgba(248, 233, 239, 0.7)");
        checkerGradient.addColorStop(1, `rgba(${creditsAccentRgb}, 0.72)`);
        checkerPatternContext.fillStyle = checkerGradient;
        checkerPatternContext.fillRect(0, 0, checkerWidth, checkerHeight);
        checkerPatternContext.globalCompositeOperation = "source-over";

        checkerContext.drawImage(checkerPatternCanvas, 0, 0, checkerWidth, checkerHeight);

        const creditsBounds = projectCredits.getBoundingClientRect();
        projectCredits.querySelectorAll(".project-credit__plane").forEach((panel) => {
            const panelBounds = panel.getBoundingClientRect();
            const panelX = panelBounds.left - creditsBounds.left;
            const panelY = panelBounds.top - creditsBounds.top;
            const panelBevel = Math.min(22, panelBounds.width * 0.05, panelBounds.height * 0.22);

            checkerContext.save();
            checkerContext.beginPath();
            checkerContext.moveTo(panelX + panelBevel, panelY);
            checkerContext.lineTo(panelX + panelBounds.width - panelBevel, panelY);
            checkerContext.lineTo(panelX + panelBounds.width, panelY + panelBevel);
            checkerContext.lineTo(panelX + panelBounds.width, panelY + panelBounds.height - panelBevel);
            checkerContext.lineTo(panelX + panelBounds.width - panelBevel, panelY + panelBounds.height);
            checkerContext.lineTo(panelX + panelBevel, panelY + panelBounds.height);
            checkerContext.lineTo(panelX, panelY + panelBounds.height - panelBevel);
            checkerContext.lineTo(panelX, panelY + panelBevel);
            checkerContext.closePath();
            checkerContext.clip();
            checkerContext.clearRect(panelX, panelY, panelBounds.width, panelBounds.height);
            checkerContext.filter = "blur(14px)";
            checkerContext.drawImage(checkerPatternCanvas, 0, 0, checkerWidth, checkerHeight);
            checkerContext.filter = "none";
            checkerContext.restore();
        });

        if (checkerMaskContext) {
            checkerMaskContext.clearRect(0, 0, checkerWidth, checkerHeight);
            const glowTargets = [
                projectCredits.querySelector(".project-credits__heading"),
                ...projectCredits.querySelectorAll(".project-credit")
            ].filter(Boolean);

            glowTargets.forEach((target, index) => {
                const targetBounds = target.getBoundingClientRect();
                const centerX = targetBounds.left - creditsBounds.left + targetBounds.width / 2;
                const centerY = targetBounds.top - creditsBounds.top + targetBounds.height / 2;
                const radiusX = Math.max(210, targetBounds.width * (index === 0 ? 0.78 : 0.82));
                const radiusY = Math.max(140, targetBounds.height * (index === 0 ? 1.8 : 2.8));

                checkerMaskContext.save();
                checkerMaskContext.translate(centerX, centerY);
                checkerMaskContext.scale(1, radiusY / radiusX);
                const glowMask = checkerMaskContext.createRadialGradient(0, 0, 0, 0, 0, radiusX);
                glowMask.addColorStop(0, "rgba(255, 255, 255, 1)");
                glowMask.addColorStop(0.5, "rgba(255, 255, 255, 0.78)");
                glowMask.addColorStop(1, "rgba(255, 255, 255, 0)");
                checkerMaskContext.fillStyle = glowMask;
                checkerMaskContext.fillRect(-radiusX, -radiusX, radiusX * 2, radiusX * 2);
                checkerMaskContext.restore();
            });

            checkerContext.globalCompositeOperation = "destination-in";
            checkerContext.drawImage(checkerMaskCanvas, 0, 0, checkerWidth, checkerHeight);
            checkerContext.globalCompositeOperation = "source-over";
        }

        if (!reducedMotionQuery.matches) {
            checkerFrame = window.requestAnimationFrame(drawCreditsChecker);
        }
    };

    const requestCreditsChecker = () => {
        if (!checkerFrame && checkerVisible) {
            checkerFrame = window.requestAnimationFrame(drawCreditsChecker);
        }
    };

    checkerImage.addEventListener("load", requestCreditsChecker);
    if (checkerCanvas?.dataset.checkerSource) {
        checkerImage.src = checkerCanvas.dataset.checkerSource;
    }

    if ("IntersectionObserver" in window) {
        const checkerObserver = new IntersectionObserver((entries) => {
            checkerVisible = entries[0]?.isIntersecting ?? false;

            if (checkerVisible) {
                requestCreditsChecker();
            } else if (checkerFrame) {
                window.cancelAnimationFrame(checkerFrame);
                checkerFrame = 0;
            }
        }, { rootMargin: "180px 0px" });
        checkerObserver.observe(projectCredits);
    }

    window.addEventListener("resize", requestCreditsChecker);
    reducedMotionQuery.addEventListener("change", requestCreditsChecker);

    const creditPanels = Array.from(projectCredits.querySelectorAll(".project-credit"));
    let creditTiltFrame = 0;
    let creditPointerY = 0;

    const resetCreditPanels = () => {
        creditPanels.forEach((credit) => {
            credit.classList.remove("is-tilting");
            credit.style.removeProperty("--credit-tilt-x");
            credit.style.removeProperty("--credit-panel-scale");
        });
    };

    const updateCreditPanels = () => {
        creditTiltFrame = 0;

        if (reducedMotionQuery.matches) {
            resetCreditPanels();
            return;
        }

        creditPanels.forEach((credit) => {
            const bounds = credit.getBoundingClientRect();
            const centerY = bounds.top + bounds.height / 2;
            const verticalDistance = creditPointerY - centerY;
            const verticalPosition = Math.max(-1, Math.min(1, verticalDistance / Math.max(180, bounds.height * 2.2)));
            const proximity = Math.max(0.34, 1 - Math.abs(verticalDistance) / 820);
            credit.classList.add("is-tilting");
            credit.style.setProperty("--credit-tilt-x", `${(-verticalPosition * 18 * proximity).toFixed(2)}deg`);
            credit.style.setProperty("--credit-panel-scale", `${(1 + proximity * 0.014).toFixed(4)}`);
        });
    };

    projectCredits.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") {
            return;
        }

        creditPointerY = event.clientY;

        if (!creditTiltFrame) {
            creditTiltFrame = window.requestAnimationFrame(updateCreditPanels);
        }
    });
    projectCredits.addEventListener("pointerleave", resetCreditPanels);

    reducedMotionQuery.addEventListener("change", () => {
        if (!reducedMotionQuery.matches) {
            return;
        }

        resetCreditPanels();
    });
}

document.querySelectorAll("[data-project-gallery]").forEach((gallery) => {
    const slides = Array.from(gallery.querySelectorAll(".project-gallery__slide"));
    const previousButton = gallery.querySelector("[data-gallery-previous]");
    const nextButton = gallery.querySelector("[data-gallery-next]");
    const zoomButton = gallery.querySelector("[data-gallery-zoom]");
    const dotButtons = Array.from(gallery.querySelectorAll("[data-gallery-index]"));
    const externalZoomButtons = gallery.hasAttribute("data-terminal-gallery-source") ? Array.from(document.querySelectorAll("[data-terminal-gallery-index]")) : [];
    const lightbox = document.querySelector("[data-project-lightbox]");
    const lightboxImage = lightbox?.querySelector("[data-lightbox-image]");
    let lightboxOutgoingImage = lightbox?.querySelector("[data-lightbox-outgoing]");
    const lightboxVideo = lightbox?.querySelector("[data-lightbox-video]");
    const lightboxFigure = lightbox?.querySelector(".project-lightbox__figure");
    const lightboxClose = lightbox?.querySelector("[data-lightbox-close]");
    const lightboxPrevious = lightbox?.querySelector("[data-lightbox-previous]");
    const lightboxNext = lightbox?.querySelector("[data-lightbox-next]");
    let activeSlide = Math.max(0, slides.findIndex((slide) => slide.classList.contains("is-active")));
    let lightboxOpen = false;
    let lightboxReturnFocus = null;

    const isVideoSlide = (slide) => slide?.hasAttribute("data-gallery-video");
    const isZoomableSlide = (slide) => slide instanceof HTMLImageElement || isVideoSlide(slide);

    const applyLightboxMedia = () => {
        const currentSlide = slides[activeSlide];

        if (!isZoomableSlide(currentSlide) || !lightboxImage) {
            return false;
        }

        if (isVideoSlide(currentSlide)) {
            if (!lightboxVideo) {
                return false;
            }

            lightboxImage.hidden = true;
            lightboxVideo.hidden = false;
            lightboxVideo.title = currentSlide.dataset.videoTitle || "Project trailer";
            lightboxVideo.src = currentSlide.dataset.videoEmbed || "";
            lightboxFigure?.classList.add("is-video");
            return true;
        }

        if (lightboxVideo) {
            lightboxVideo.src = "";
            lightboxVideo.hidden = true;
        }

        lightboxFigure?.classList.remove("is-video");
        lightboxImage.hidden = false;
        lightboxImage.src = currentSlide.src;
        lightboxImage.alt = currentSlide.alt;
        return true;
    };

    const syncLightboxMedia = (direction = 0) => {
        if (!lightboxFigure || !lightboxOpen) {
            return;
        }

        if (!direction || reducedMotionQuery.matches) {
            lightboxFigure?.classList.remove("is-sliding-next", "is-sliding-previous");
            lightboxOutgoingImage?.remove();
            lightboxOutgoingImage = null;
            applyLightboxMedia();
            return;
        }

        const directionName = direction > 0 ? "next" : "previous";
        const slideClass = `is-sliding-${directionName}`;

        lightboxOutgoingImage?.remove();
        const outgoingMedia = lightboxVideo && !lightboxVideo.hidden ? lightboxVideo : lightboxImage;
        lightboxOutgoingImage = outgoingMedia.cloneNode(true);
        lightboxOutgoingImage.removeAttribute("data-lightbox-image");
        lightboxOutgoingImage.removeAttribute("data-lightbox-video");
        lightboxOutgoingImage.removeAttribute("data-lightbox-outgoing");
        lightboxOutgoingImage.removeAttribute("hidden");
        lightboxOutgoingImage.classList.add("project-lightbox__outgoing");
        lightboxOutgoingImage.setAttribute("aria-hidden", "true");
        lightboxOutgoingImage.setAttribute("tabindex", "-1");
        lightboxFigure.append(lightboxOutgoingImage);
        applyLightboxMedia();
        lightboxFigure.classList.remove("is-sliding-next", "is-sliding-previous");
        void lightboxFigure.offsetWidth;
        lightboxFigure.classList.add(slideClass);
    };

    lightboxFigure?.addEventListener("animationend", (event) => {
        if (event.target === lightboxImage || event.target === lightboxVideo) {
            lightboxFigure.classList.remove("is-sliding-next", "is-sliding-previous");
            lightboxOutgoingImage?.remove();
            lightboxOutgoingImage = null;
        }
    });

    const showSlide = (nextIndex, requestedDirection = 0) => {
        if (!slides.length) {
            return;
        }

        const previousSlide = activeSlide;
        activeSlide = (nextIndex + slides.length) % slides.length;
        const direction = requestedDirection || (activeSlide === previousSlide ? 0 : activeSlide > previousSlide ? 1 : -1);

        slides.forEach((slide, index) => {
            const isActive = index === activeSlide;
            slide.hidden = false;
            slide.classList.toggle("is-active", isActive);
            slide.setAttribute("aria-hidden", String(!isActive));

            if (!isActive && slide instanceof HTMLIFrameElement) {
                slide.contentWindow?.postMessage(JSON.stringify({
                    event: "command",
                    func: "pauseVideo",
                    args: []
                }), "*");
            }
        });

        const activeSlideIsZoomable = isZoomableSlide(slides[activeSlide]);
        gallery.classList.toggle("is-video-active", !activeSlideIsZoomable);

        if (zoomButton) {
            zoomButton.disabled = !activeSlideIsZoomable;
            zoomButton.setAttribute("aria-hidden", String(!activeSlideIsZoomable));
        }

        dotButtons.forEach((dotButton, index) => {
            const isActive = index === activeSlide;
            dotButton.classList.toggle("is-active", isActive);
            dotButton.setAttribute("aria-current", String(isActive));
        });

        syncLightboxMedia(direction);
    };

    const openLightbox = () => {
        if (!lightbox || !lightboxImage || !isZoomableSlide(slides[activeSlide])) {
            return;
        }

        lightboxReturnFocus = document.activeElement;
        lightboxOpen = true;
        syncLightboxMedia();
        lightbox.inert = false;
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.classList.add("project-lightbox-open");
        lightboxClose?.focus();
    };

    const closeLightbox = () => {
        if (!lightbox || !lightboxOpen) {
            return;
        }

        lightboxOpen = false;
        lightbox.inert = true;
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.classList.remove("project-lightbox-open");

        if (lightboxVideo) {
            lightboxVideo.src = "";
            lightboxVideo.hidden = true;
        }

        lightboxOutgoingImage?.remove();
        lightboxOutgoingImage = null;

        if (lightboxReturnFocus instanceof HTMLElement) {
            lightboxReturnFocus.focus();
        }
    };

    previousButton?.addEventListener("click", () => showSlide(activeSlide - 1, -1));
    nextButton?.addEventListener("click", () => showSlide(activeSlide + 1, 1));
    zoomButton?.addEventListener("click", openLightbox);
    dotButtons.forEach((dotButton) => {
        dotButton.addEventListener("click", () => {
            const targetIndex = Number(dotButton.dataset.galleryIndex);
            showSlide(targetIndex, targetIndex === activeSlide ? 0 : targetIndex > activeSlide ? 1 : -1);
        });
    });
    externalZoomButtons.forEach((externalButton) => {
        externalButton.addEventListener("click", () => {
            const targetIndex = Number(externalButton.dataset.terminalGalleryIndex);

            if (!Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= slides.length) {
                return;
            }

            const direction = targetIndex === activeSlide ? 0 : targetIndex > activeSlide ? 1 : -1;
            showSlide(targetIndex, direction);
            openLightbox();
        });
    });
    lightboxClose?.addEventListener("click", closeLightbox);
    lightboxPrevious?.addEventListener("click", () => showSlide(activeSlide - 1, -1));
    lightboxNext?.addEventListener("click", () => showSlide(activeSlide + 1, 1));
    lightbox?.addEventListener("click", (event) => {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });
    document.addEventListener("keydown", (event) => {
        if (!lightboxOpen) {
            return;
        }

        if (event.key === "Escape") {
            closeLightbox();
        } else if (event.key === "ArrowLeft") {
            showSlide(activeSlide - 1, -1);
        } else if (event.key === "ArrowRight") {
            showSlide(activeSlide + 1, 1);
        }
    });
    showSlide(activeSlide);
});
