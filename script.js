/**
 * Portfolio Website - JavaScript
 * Handles all interactivity: theme toggle, navigation, project filters,
 * accordion expand/collapse, CV download, LinkedIn copy, toast notifications,
 * reveal-on-scroll animations, and back-to-top functionality.
 */

// ===================================
// Experience Duration Auto-Calculator
// ===================================
(function() {
    // Career milestones (fixed dates)
    const INFOSEC_START = new Date(2024, 2, 1);  // Mar 2024 (month is 0-indexed)
    const INFRA_START = new Date(2017, 4, 1);    // May 2017
    const INFRA_END = new Date(2024, 2, 1);      // Mar 2024 (when InfoSec started)
    
    /**
     * Calculate duration between two dates (LinkedIn-style: counts both start and end months)
     * @param {Date} startDate - Start date
     * @param {Date} endDate - End date (defaults to today)
     * @returns {Object} - { years, months, totalMonths }
     */
    function calculateDuration(startDate, endDate = new Date()) {
        // LinkedIn-style calculation: include both start and end months
        let totalMonths = (endDate.getFullYear() - startDate.getFullYear()) * 12 
                        + (endDate.getMonth() - startDate.getMonth()) 
                        + 1; // +1 to include the starting month
        
        const years = Math.floor(totalMonths / 12);
        const months = totalMonths % 12;
        
        return {
            years: years,
            months: months,
            totalMonths: totalMonths
        };
    }
    
    /**
     * Format duration as human-readable string
     * @param {Object} duration - { years, months }
     * @param {boolean} shortFormat - Use "yr/mo" instead of "year/months"
     * @returns {string} - e.g., "1 year 10 months" or "6 years"
     */
    function formatDuration(duration, shortFormat = false) {
        const { years, months } = duration;
        const parts = [];
        
        if (years > 0) {
            parts.push(`${years} ${shortFormat ? 'yr' : (years === 1 ? 'year' : 'years')}`);
        }
        if (months > 0) {
            parts.push(`${months} ${shortFormat ? 'mo' : (months === 1 ? 'month' : 'months')}`);
        }
        
        return parts.join(' ') || '0 months';
    }
    
    /**
     * Update all experience duration elements in the DOM
     */
    function updateExperienceDurations() {
        const today = new Date();
        
        // Calculate durations
        const infosecDuration = calculateDuration(INFOSEC_START, today);
        const infraDuration = calculateDuration(INFRA_START, INFRA_END);
        const totalDuration = calculateDuration(INFRA_START, today);
        
        // InfoSec: always show X+ years
        let infosecYears = infosecDuration.years;
        let infosecDisplay = infosecYears + '+';

        // Total career: auto-calculated from May 2017 so it never goes stale
        const totalYears = totalDuration.years;
        const updates = {
            'total-exp': totalYears + '+ Years',
            'total-exp-hero': totalYears + '+'
        };

        for (const [id, value] of Object.entries(updates)) {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        }
    }
    
    // Run on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateExperienceDurations);
    } else {
        updateExperienceDurations();
    }
})();

// ===================================
// Resume Download Function (Global)
// ===================================
function downloadResume() {
    try {
        if (typeof resumeBase64 === 'undefined' || !resumeBase64) {
            alert('Resume data not loaded. Please refresh the page and try again.');
            return;
        }

        // Convert base64 to blob (CSP-safe, works with blob: URLs)
        var byteCharacters = atob(resumeBase64);
        var byteNumbers = new Array(byteCharacters.length);
        for (var i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        var byteArray = new Uint8Array(byteNumbers);
        var blob = new Blob([byteArray], { type: 'application/pdf' });

        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'Akshay_Suryawanshi_CV.pdf';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function() { URL.revokeObjectURL(url); }, 5000);
    } catch (err) {
        console.error('Resume download failed:', err);
        alert('Resume download failed. Please try again or contact me directly.');
    }
}

// ===================================
// Copy LinkedIn URL
// ===================================
function copyLinkedIn() {
    const linkedInUrl = 'https://linkedin.com/in/akshay-suryawanshi';
    navigator.clipboard.writeText(linkedInUrl).then(() => {
        const btns = document.querySelectorAll('.contact__copy-btn');
        const copyBtn = btns[btns.length - 1]; // LinkedIn is the last copy button
        const originalHTML = copyBtn.innerHTML;
        copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg> Copied!`;
        setTimeout(() => {
            copyBtn.innerHTML = originalHTML;
        }, 2000);
    });
}

(function () {
    'use strict';

    // ===================================
    // DOM Elements
    // ===================================
    const elements = {
        // Navigation
        header: document.getElementById('header'),
        navMenu: document.getElementById('nav-menu'),
        navToggle: document.getElementById('nav-toggle'),
        navClose: document.getElementById('nav-close'),
        navLinks: document.querySelectorAll('.nav__link'),

        // Theme
        themeToggle: document.getElementById('theme-toggle'),

        // Back to top
        backToTop: document.getElementById('back-to-top'),

        // Toast
        toast: document.getElementById('toast'),

        // Project filters
        filterBtns: document.querySelectorAll('.filter-btn'),
        projectCards: document.querySelectorAll('.project-card'),

        // Project toggles (for project cards)
        projectToggles: document.querySelectorAll('.project-card__toggle'),
        
        // Timeline toggles (for experience section - progressive disclosure)
        timelineToggles: document.querySelectorAll('.timeline__toggle'),


        // Reveal elements
        revealElements: document.querySelectorAll('.reveal'),

        // Sections for scroll spy
        sections: document.querySelectorAll('section[id]')
    };

    // ===================================
    // Theme Management
    // ===================================
    const ThemeManager = {
        STORAGE_KEY: 'portfolio-theme',
        DARK: 'dark',
        LIGHT: 'light',

        init() {
            const savedTheme = localStorage.getItem(this.STORAGE_KEY);
            
            if (savedTheme) {
                this.setTheme(savedTheme);
            } else {
                // Check system preference
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                this.setTheme(prefersDark ? this.DARK : this.LIGHT);
            }

            // Listen for system preference changes
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
                if (!localStorage.getItem(this.STORAGE_KEY)) {
                    this.setTheme(e.matches ? this.DARK : this.LIGHT);
                }
            });

            // Toggle button event
            elements.themeToggle?.addEventListener('click', () => this.toggle());
        },

        setTheme(theme) {
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem(this.STORAGE_KEY, theme);
        },

        toggle() {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === this.DARK ? this.LIGHT : this.DARK;
            this.setTheme(newTheme);
        }
    };

    // ===================================
    // Navigation
    // ===================================
    const Navigation = {
        backdrop: null,

        init() {
            // Dimmed backdrop behind the mobile menu; clicking it closes the menu
            if (elements.navMenu) {
                this.backdrop = document.createElement('div');
                this.backdrop.className = 'nav__backdrop';
                this.backdrop.setAttribute('aria-hidden', 'true');
                elements.navMenu.parentNode.insertBefore(this.backdrop, elements.navMenu);
                this.backdrop.addEventListener('click', () => this.closeMenu(true));
            }

            // Mobile menu toggle
            elements.navToggle?.addEventListener('click', () => {
                if (elements.navMenu?.classList.contains('show')) {
                    this.closeMenu(true);
                } else {
                    this.openMenu();
                }
            });
            elements.navClose?.addEventListener('click', () => this.closeMenu(true));

            // Close menu when clicking a link (focus follows the in-page jump)
            elements.navLinks.forEach(link => {
                link.addEventListener('click', () => this.closeMenu(false));
            });

            // Escape closes and returns focus; Tab stays inside the open menu
            document.addEventListener('keydown', (e) => {
                if (!elements.navMenu?.classList.contains('show')) return;
                if (e.key === 'Escape') {
                    this.closeMenu(true);
                } else if (e.key === 'Tab') {
                    this.trapFocus(e);
                }
            });

            // Close the drawer if the viewport grows to the full-nav layout
            const desktopNav = window.matchMedia('(min-width: 1100px)');
            desktopNav.addEventListener('change', (e) => {
                if (e.matches) this.closeMenu(false);
            });

            // Header scroll effect
            window.addEventListener('scroll', () => this.handleScroll(), { passive: true });

            // Smooth scroll for anchor links
            this.initSmoothScroll();

            // Scroll spy
            this.initScrollSpy();
        },

        focusables() {
            return Array.from(elements.navMenu.querySelectorAll('a[href], button:not([disabled])'))
                .filter(el => el.offsetParent !== null);
        },

        openMenu() {
            if (!elements.navMenu) return;
            elements.navMenu.classList.add('show');
            this.backdrop?.classList.add('show');
            elements.navToggle?.setAttribute('aria-expanded', 'true');
            document.body.style.overflow = 'hidden';
            // Move focus into the menu. The drawer can still be mid style-change
            // (e.g. under reduced motion), so retry for a few frames until it lands.
            const focusFirst = (tries) => {
                const first = this.focusables()[0];
                if (!first) return;
                first.focus({ preventScroll: true });
                if (document.activeElement !== first && tries > 0) {
                    requestAnimationFrame(() => focusFirst(tries - 1));
                }
            };
            focusFirst(5);
        },

        closeMenu(returnFocus) {
            if (!elements.navMenu?.classList.contains('show')) return;
            elements.navMenu.classList.remove('show');
            this.backdrop?.classList.remove('show');
            elements.navToggle?.setAttribute('aria-expanded', 'false');
            document.body.style.overflow = '';
            if (returnFocus) elements.navToggle?.focus({ preventScroll: true });
        },

        trapFocus(e) {
            const items = this.focusables();
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            } else if (!elements.navMenu.contains(document.activeElement)) {
                e.preventDefault();
                first.focus();
            }
        },

        handleScroll() {
            const scrollY = window.scrollY;

            // Header shadow on scroll
            if (scrollY > 50) {
                elements.header?.classList.add('scrolled');
            } else {
                elements.header?.classList.remove('scrolled');
            }

            // Back to top visibility
            if (scrollY > 500) {
                elements.backToTop?.removeAttribute('hidden');
            } else {
                elements.backToTop?.setAttribute('hidden', '');
            }
        },

        initSmoothScroll() {
            document.querySelectorAll('a[href^="#"]').forEach(anchor => {
                anchor.addEventListener('click', (e) => {
                    const href = anchor.getAttribute('href');
                    if (href === '#') return;

                    const target = document.querySelector(href);
                    if (target) {
                        e.preventDefault();
                        
                        // Immediately set active link on click
                        const sectionId = href.replace('#', '');
                        this.setActiveLink(sectionId);
                        
                        target.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start'
                        });

                        // Update URL without triggering scroll
                        history.pushState(null, '', href);
                    }
                });
            });
        },

        initScrollSpy() {
            const observerOptions = {
                root: null,
                rootMargin: '-10% 0px -60% 0px',
                threshold: 0
            };

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const id = entry.target.getAttribute('id');
                        this.setActiveLink(id);
                    }
                });
            }, observerOptions);

            elements.sections.forEach(section => observer.observe(section));

            // Special handling for contact section at bottom
            window.addEventListener('scroll', () => {
                const scrollPosition = window.scrollY + window.innerHeight;
                const documentHeight = document.documentElement.scrollHeight;
                if (documentHeight - scrollPosition < 100) {
                    this.setActiveLink('contact');
                }
            }, { passive: true });
        },

        setActiveLink(sectionId) {
            elements.navLinks.forEach(link => {
                link.classList.remove('active');
                if (link.getAttribute('href') === `#${sectionId}`) {
                    link.classList.add('active');
                }
            });
        }
    };

    // ===================================
    // Back to Top
    // ===================================
    const BackToTop = {
        init() {
            elements.backToTop?.addEventListener('click', () => {
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            });
        }
    };

    // ===================================
    // Project Filters
    // ===================================
    const ProjectFilters = {
        init() {
            elements.filterBtns.forEach(btn => {
                btn.addEventListener('click', () => this.filter(btn));
            });
        },

        filter(activeBtn) {
            const filterValue = activeBtn.dataset.filter;

            // Update active button
            elements.filterBtns.forEach(btn => btn.classList.remove('active'));
            activeBtn.classList.add('active');

            // Get category headers
            const categoryHeaders = document.querySelectorAll('.projects__category');

            // Filter projects
            elements.projectCards.forEach(card => {
                const category = card.dataset.category;
                
                if (filterValue === 'all' || category === filterValue) {
                    card.classList.remove('hidden');
                    // Re-trigger animation
                    card.style.animation = 'none';
                    card.offsetHeight; // Trigger reflow
                    card.style.animation = '';
                } else {
                    card.classList.add('hidden');
                }
            });

            // Show/hide category headers based on filter
            categoryHeaders.forEach(header => {
                const title = header.querySelector('.projects__category-title').textContent.toLowerCase();
                
                if (filterValue === 'all') {
                    header.style.display = '';
                } else if (filterValue === 'infrastructure' && title.includes('infrastructure')) {
                    header.style.display = '';
                } else if (filterValue === 'security' && title.includes('information security')) {
                    header.style.display = '';
                } else if (filterValue === 'leadership' && title.includes('leadership')) {
                    header.style.display = '';
                } else {
                    header.style.display = 'none';
                }
            });

            ProjectLimit.reset();
        }
    };

    // ===================================
    // Projects: phones show the first 6 cards of the active filter,
    // plus a "Show all projects" button (aria-expanded).
    // ===================================
    const ProjectLimit = {
        LIMIT: 6,
        expanded: false,
        mq: window.matchMedia('(max-width: 768px)'),
        button: document.getElementById('projects-more-toggle'),

        init() {
            if (!this.button) return;
            this.button.addEventListener('click', () => {
                this.expanded = !this.expanded;
                this.apply();
                if (!this.expanded) {
                    // collapsed content no longer pushes the page down: keep the button in view
                    const r = this.button.getBoundingClientRect();
                    if (r.top < 0 || r.bottom > window.innerHeight) {
                        this.button.scrollIntoView({ block: 'center', behavior: 'instant' });
                    }
                }
            });
            this.mq.addEventListener('change', () => this.apply());
            this.apply();
        },

        reset() {
            this.expanded = false;
            this.apply();
        },

        apply() {
            if (!this.button) return;
            const limited = this.mq.matches && !this.expanded;
            const matching = Array.from(elements.projectCards).filter(c => !c.classList.contains('hidden'));
            matching.forEach((card, i) => card.classList.toggle('is-limited', limited && i >= this.LIMIT));
            elements.projectCards.forEach(card => {
                if (card.classList.contains('hidden')) card.classList.remove('is-limited');
            });

            // Hide category headers whose grid currently shows no cards
            document.querySelectorAll('.projects__grid').forEach(grid => {
                const header = grid.previousElementSibling;
                if (!header || !header.classList.contains('projects__category')) return;
                const anyVisible = Array.from(grid.querySelectorAll('.project-card'))
                    .some(c => !c.classList.contains('hidden') && !c.classList.contains('is-limited'));
                header.classList.toggle('is-empty', !anyVisible);
            });

            const needed = this.mq.matches && matching.length > this.LIMIT;
            this.button.hidden = !needed;
            this.button.setAttribute('aria-expanded', String(this.expanded));
            const label = this.button.querySelector('.impact-toggle__label');
            if (label) label.textContent = this.expanded ? 'Show fewer projects' : 'Show all projects';
        }
    };

    // ===================================
    // Core Domains: <=768px each card becomes an expand/collapse item
    // (heading button + aria-expanded); restored to static cards above.
    // ===================================
    const DomainAccordion = {
        mq: window.matchMedia('(max-width: 768px)'),
        cards: document.querySelectorAll('#domains .highlight-card'),
        chevron: '<svg class="icon highlight-card__chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>',

        init() {
            if (!this.cards.length) return;
            this.mq.addEventListener('change', () => this.sync());
            this.sync();
        },

        sync() {
            this.cards.forEach((card, i) => {
                const title = card.querySelector('.highlight-card__title');
                const desc = card.querySelector('.highlight-card__description');
                if (!title || !desc) return;
                const btn = title.querySelector('.highlight-card__toggle');
                if (this.mq.matches && !btn) {
                    desc.id = desc.id || `domain-desc-${i + 1}`;
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'highlight-card__toggle';
                    b.setAttribute('aria-expanded', 'false');
                    b.setAttribute('aria-controls', desc.id);
                    b.innerHTML = '<span></span>' + this.chevron;
                    b.firstChild.textContent = title.textContent;
                    title.textContent = '';
                    title.appendChild(b);
                    desc.hidden = true;
                    b.addEventListener('click', () => {
                        const open = b.getAttribute('aria-expanded') === 'true';
                        b.setAttribute('aria-expanded', String(!open));
                        desc.hidden = open;
                    });
                } else if (!this.mq.matches && btn) {
                    title.textContent = btn.firstChild.textContent;
                    desc.hidden = false;
                }
            });
        }
    };

    // ===================================
    // Project Accordion
    // ===================================
    const ProjectAccordion = {
        init() {
            elements.projectToggles.forEach(toggle => {
                toggle.addEventListener('click', () => this.toggle(toggle));
            });
        },

        toggle(button) {
            const isExpanded = button.getAttribute('aria-expanded') === 'true';
            const detailsId = button.getAttribute('aria-controls');
            const details = document.getElementById(detailsId);

            if (isExpanded) {
                button.setAttribute('aria-expanded', 'false');
                details?.setAttribute('hidden', '');
                button.querySelector('span').textContent = 'View Details';
            } else {
                button.setAttribute('aria-expanded', 'true');
                details?.removeAttribute('hidden');
                button.querySelector('span').textContent = 'Hide Details';
            }
        }
    };

    // ===================================
    // Timeline Accordion (Experience Section)
    // UX: Progressive disclosure - keeps summary visible for quick HR scan,
    // allows hiring managers to deep-dive into technical details
    // ===================================
    const TimelineAccordion = {
        init() {
            elements.timelineToggles.forEach(toggle => {
                toggle.addEventListener('click', () => this.toggle(toggle));
            });
        },

        toggle(button) {
            const isExpanded = button.getAttribute('aria-expanded') === 'true';
            const detailsId = button.getAttribute('aria-controls');
            const details = document.getElementById(detailsId);

            if (isExpanded) {
                button.setAttribute('aria-expanded', 'false');
                details?.setAttribute('hidden', '');
                button.querySelector('span').textContent = 'View Technical Details';
            } else {
                button.setAttribute('aria-expanded', 'true');
                details?.removeAttribute('hidden');
                button.querySelector('span').textContent = 'Hide Technical Details';
                
                // Smooth scroll to ensure expanded content is visible
                setTimeout(() => {
                    const rect = details.getBoundingClientRect();
                    const isVisible = rect.top >= 0 && rect.bottom <= window.innerHeight;
                    if (!isVisible) {
                        button.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }, 100);
            }
        }
    };

    // ===================================
    // Toast Notifications
    // ===================================
    const Toast = {
        timeout: null,

        show(message = 'Copied to clipboard!') {
            if (this.timeout) {
                clearTimeout(this.timeout);
            }

            const messageEl = elements.toast?.querySelector('.toast__message');
            if (messageEl) {
                messageEl.textContent = message;
            }

            elements.toast?.removeAttribute('hidden');

            this.timeout = setTimeout(() => {
                elements.toast?.setAttribute('hidden', '');
            }, 3000);
        }
    };

    // ===================================
    // Reveal on Scroll
    // ===================================
    const RevealOnScroll = {
        init() {
            const observerOptions = {
                root: null,
                rootMargin: '0px 0px -100px 0px',
                threshold: 0.1
            };

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        // Optionally unobserve after reveal
                        // observer.unobserve(entry.target);
                    }
                });
            }, observerOptions);

            elements.revealElements.forEach(el => observer.observe(el));
        }
    };

    // ===================================
    // Keyboard Navigation
    // ===================================
    const KeyboardNav = {
        init() {
            // Handle keyboard navigation for filter buttons
            const filterContainer = document.querySelector('.projects__filters');
            if (filterContainer) {
                filterContainer.addEventListener('keydown', (e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                        const buttons = Array.from(elements.filterBtns);
                        const currentIndex = buttons.indexOf(document.activeElement);
                        
                        if (currentIndex !== -1) {
                            let newIndex;
                            if (e.key === 'ArrowRight') {
                                newIndex = (currentIndex + 1) % buttons.length;
                            } else {
                                newIndex = (currentIndex - 1 + buttons.length) % buttons.length;
                            }
                            buttons[newIndex].focus();
                        }
                    }
                });
            }
        }
    };

    // ===================================
    // Performance Optimizations
    // ===================================
    const Performance = {
        init() {
            // Debounce scroll events
            let scrollTimeout;
            const originalScroll = Navigation.handleScroll.bind(Navigation);
            
            window.removeEventListener('scroll', originalScroll);
            window.addEventListener('scroll', () => {
                if (scrollTimeout) {
                    cancelAnimationFrame(scrollTimeout);
                }
                scrollTimeout = requestAnimationFrame(() => {
                    Navigation.handleScroll();
                });
            }, { passive: true });
        }
    };

    // ===================================
    // Initialize Everything
    // ===================================
    function init() {
        ThemeManager.init();
        Navigation.init();
        BackToTop.init();
        ProjectFilters.init();
        ProjectLimit.init();
        DomainAccordion.init();
        ProjectAccordion.init();
        TimelineAccordion.init();
        RevealOnScroll.init();
        KeyboardNav.init();
        Performance.init();

        // Initial reveal for elements above the fold
        setTimeout(() => {
            document.querySelectorAll('.hero .reveal').forEach(el => {
                el.classList.add('visible');
            });
        }, 100);
    }

    // Run on DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

// ===================================
// Event Listeners (CSP-safe, no inline handlers)
// ===================================
document.addEventListener('DOMContentLoaded', function() {
    // Download resume buttons
    var heroBtn = document.getElementById('download-resume-hero');
    if (heroBtn) heroBtn.addEventListener('click', downloadResume);

    var contactBtn = document.getElementById('download-resume-contact');
    if (contactBtn) contactBtn.addEventListener('click', downloadResume);

    var menuCvBtn = document.getElementById('download-resume-menu');
    if (menuCvBtn) menuCvBtn.addEventListener('click', downloadResume);

    // Profile photo: block the context menu (was an inline handler the CSP blocked)
    var profilePhoto = document.querySelector('.profile-photo');
    if (profilePhoto) profilePhoto.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // LinkedIn copy
    var copyLinkedInBtn = document.getElementById('copy-linkedin-btn');
    if (copyLinkedInBtn) copyLinkedInBtn.addEventListener('click', copyLinkedIn);

    // Impact "See all initiatives" expand/collapse.
    // Wrapper uses aria-hidden + grid-template-rows transition for two-way smoothness.
    var impactToggle = document.getElementById('impact-toggle');
    var impactExtrasWrap = document.getElementById('impact-extras-wrap');
    if (impactToggle && impactExtrasWrap) {
        impactToggle.addEventListener('click', function () {
            var expanded = impactToggle.getAttribute('aria-expanded') === 'true';
            impactToggle.setAttribute('aria-expanded', String(!expanded));
            impactExtrasWrap.setAttribute('aria-hidden', String(expanded));
            var label = impactToggle.querySelector('.impact-toggle__label');
            if (label) label.textContent = expanded ? 'See all initiatives' : 'Show fewer';
        });
    }

    // Hero collapsibles: intro "Read more" / "Show less" and "Show all skills".
    setupHeroToggle('hero-more-toggle', 'hero-more', 'Read more', 'Show less');
    setupHeroToggle('hero-skills-toggle', 'hero-skills-more', 'Show all skills', 'Show fewer skills');

    function setupHeroToggle(toggleId, panelId, moreLabel, lessLabel) {
        var toggle = document.getElementById(toggleId);
        var panel = document.getElementById(panelId);
        if (!toggle || !panel) return;
        toggle.addEventListener('click', function () {
            var expanded = toggle.getAttribute('aria-expanded') === 'true';
            toggle.setAttribute('aria-expanded', String(!expanded));
            panel.setAttribute('aria-hidden', String(expanded));
            var label = toggle.querySelector('.impact-toggle__label');
            if (label) label.textContent = expanded ? moreLabel : lessLabel;
            if (expanded) scrollHeroToggleIntoView(toggle, panel);
        });
    }

    // After "Show less", the collapsed text no longer pushes the page down, so the
    // button can end up above the viewport. Work out where the button will sit once
    // the collapse finishes and, if it won't be fully visible, scroll it to ~120px
    // below the fixed header (instantly if the user prefers reduced motion).
    function scrollHeroToggleIntoView(toggle, panel) {
        var header = document.getElementById('header');
        var headerHeight = header ? header.getBoundingClientRect().height : 0;
        var collapsingHeight = panel.getBoundingClientRect().height;
        var rect = toggle.getBoundingClientRect();
        var finalTop = rect.top - collapsingHeight;
        var finalBottom = rect.bottom - collapsingHeight;
        if (finalTop >= headerHeight && finalBottom <= window.innerHeight) return;

        var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({
            top: Math.max(0, window.scrollY + finalTop - headerHeight - 120),
            behavior: reduceMotion ? 'instant' : 'smooth'
        });
    }

    // Case Study card accordion toggles.
    document.querySelectorAll('.case-study-card__toggle').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var expanded = btn.getAttribute('aria-expanded') === 'true';
            btn.setAttribute('aria-expanded', String(!expanded));
            var targetId = btn.getAttribute('aria-controls');
            var details = targetId && document.getElementById(targetId);
            if (details) details.hidden = expanded;
            var label = btn.querySelector('span');
            if (label) label.textContent = expanded ? 'Read case study' : 'Hide case study';
        });
    });
});
