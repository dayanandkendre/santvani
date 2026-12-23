var santvaniNavigationOnly = document.currentScript?.hasAttribute("data-navigation-only") ||
    window.location.pathname.toLowerCase().startsWith("/photo/");
var santvaniAnalyticsEnabled = document.currentScript?.hasAttribute("data-analytics");

document.addEventListener("DOMContentLoaded", function () {
    // =========================================================
    // 🍔 १. हॅम्बर्गर मेनू आणि नेव्हिगेशन लॉजिक (Fixed)
    // =========================================================
    function initNavigation() {
        const navContainer = document.querySelector(".nav-container");
        const navLinks = document.querySelector(".nav-links");
        if (!navContainer || !navLinks || navContainer.dataset.navigationInitialized === "true") return;
        navContainer.dataset.navigationInitialized = "true";

        // Preserve the desktop menu width; the drawer has a dedicated Amrutvani link.
        const ekadashi = Array.from(navLinks.children).find(item =>
            item.querySelector(':scope > a[href$="ekadashi-vrat.html"]'));
        let menuItem = navLinks.querySelector(':scope > li > a[href="/amrutvani.html"]')?.parentElement;
        if (!menuItem) {
            menuItem = document.createElement('li');
            const link = document.createElement('a');
            link.href = '/amrutvani.html';
            link.textContent = 'अमृतवाणी';
            menuItem.append(link);
            if (ekadashi) ekadashi.after(menuItem);
            else navLinks.insertBefore(menuItem, navLinks.querySelector(':scope > .dropdown'));
        }
        const readingCta = navContainer.querySelector('.btn-nav');
        if (readingCta?.textContent.trim() === 'वाचन सुरू करा') {
            readingCta.href = '/amrutvani.html';
            readingCta.textContent = 'अमृतवाणी';
            readingCta.classList.add('amrutvani-header-cta');
        }

        const hasDesktopCta = readingCta?.getAttribute('href') === '/amrutvani.html';
        menuItem.classList.toggle('nav-amrutvani-mobile', hasDesktopCta);

        const mobile = window.matchMedia("(max-width: 768px)");
        const disclosures = [];
        let overlay = document.querySelector(".menu-overlay");
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.className = "menu-overlay";
            document.body.appendChild(overlay);
        }
        overlay.setAttribute("aria-hidden", "true");

        let hamburger = document.querySelector(".hamburger-toggle");
        if (!hamburger) {
            hamburger = document.createElement("button");
            hamburger.className = "hamburger-toggle";
            hamburger.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
            navLinks.before(hamburger);
        }
        hamburger.type = "button";
        if (!navLinks.id) navLinks.id = "site-navigation-links";
        hamburger.setAttribute("aria-controls", navLinks.id);

        function setDrawer(open, returnFocus) {
            hamburger.classList.toggle("active", open);
            navLinks.classList.toggle("active", open);
            overlay.classList.toggle("active", open);
            hamburger.setAttribute("aria-expanded", String(open));
            hamburger.setAttribute("aria-label", open ? "मेनू बंद करा" : "मेनू उघडा");
            const icon = hamburger.querySelector("i");
            if (icon) icon.className = open ? "fa-solid fa-xmark" : "fa-solid fa-bars";
            navLinks.inert = mobile.matches && !open;
            if (!open) disclosures.forEach(close => close());
            if (returnFocus) hamburger.focus();
        }

        hamburger.addEventListener("click", function () {
            const open = !navLinks.classList.contains("active");
            setDrawer(open, !open);
        });
        overlay.addEventListener("click", () => setDrawer(false, true));
        navContainer.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && navLinks.classList.contains("active")) {
                event.preventDefault();
                setDrawer(false, true);
            }
        });

        navLinks.querySelectorAll(".dropdown").forEach(function (dropdown, index) {
            const toggle = dropdown.querySelector(".dropdown-toggle");
            const list = dropdown.querySelector(".dropdown-menu");
            if (!toggle || !list) return;

            dropdown.dataset.disclosure = "";
            if (!list.id) list.id = navLinks.id + "-more-" + (index + 1);
            toggle.setAttribute("aria-controls", list.id);
            if (toggle.tagName === "A") toggle.setAttribute("role", "button");

            function setOpen(open) {
                dropdown.classList.toggle("open", open);
                toggle.setAttribute("aria-expanded", String(open));
            }
            setOpen(false);
            disclosures.push(() => setOpen(false));
            toggle.addEventListener("click", function (event) {
                event.preventDefault();
                setOpen(!dropdown.classList.contains("open"));
            });
            dropdown.addEventListener("keydown", function (event) {
                if (event.key === " " && event.target === toggle && toggle.tagName === "A") {
                    event.preventDefault();
                    toggle.click();
                } else if (event.key === "Escape" && dropdown.classList.contains("open")) {
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(false);
                    toggle.focus();
                }
            });
            dropdown.addEventListener("mouseenter", () => { if (!mobile.matches) setOpen(true); });
            dropdown.addEventListener("mouseleave", () => {
                if (!mobile.matches && !dropdown.contains(document.activeElement)) setOpen(false);
            });
            dropdown.addEventListener("focusout", (event) => {
                if (!dropdown.contains(event.relatedTarget)) setOpen(false);
            });
        });

        function updateLayout() {
            menuItem.hidden = hasDesktopCta && !mobile.matches;
            setDrawer(false, false);
            let bottomNav = document.querySelector(".bottom-nav-bar");
            if (mobile.matches && !bottomNav) {
                bottomNav = document.createElement("nav");
                bottomNav.className = "bottom-nav-bar";
                bottomNav.setAttribute("aria-label", "झटपट दुवे");
                bottomNav.innerHTML = `
                    <a href="/index.html" class="bottom-nav-item">
                        <i class="fa-solid fa-house" aria-hidden="true"></i>
                        <span>मुख्य पृष्ठ</span>
                    </a>
                    <a href="/sarth-haripath.html" class="bottom-nav-item">
                        <i class="fa-solid fa-book-open" aria-hidden="true"></i>
                        <span>हरिपाठ</span>
                    </a>
                    <a href="/sant-sahitya.html" class="bottom-nav-item">
                        <i class="fa-solid fa-landmark" aria-hidden="true"></i>
                        <span>संत साहित्य</span>
                    </a>
                    <a href="/madat.html" class="bottom-nav-item">
                        <i class="fa-solid fa-hand-holding-heart" aria-hidden="true"></i>
                        <span>मदत</span>
                    </a>
                `;
                document.body.appendChild(bottomNav);
            }
            if (bottomNav) bottomNav.hidden = !mobile.matches;
        }
        mobile.addEventListener("change", updateLayout);
        updateLayout();
    }

    initNavigation();
    if (santvaniNavigationOnly) return;

    // =========================================================
    // 🔥 2. SHARE BUTTONS + ADVANCED FIREBASE COMMENTS SYSTEM
    // =========================================================
    var currentPath = window.location.pathname.toLowerCase();
    
    var excludedPages = [
        "index.html", "about.html", "contact.html", "privacy-policy.html",
        "terms.html", "disclaimer.html", "abhang-gatha.html", "bharude-gavlani.html",
        "granth-sampada.html", "kabir-doha.html", "santache-prasang.html", "sant-sahitya.html",
        "sant-subhashite.html", "san-utsav.html", "sarth-haripath.html", "vangmay-sangrah.html",
        "eknath-gatha.html", "muktabai-gatha.html", "namdev-gatha.html", "nilobaray-gatha.html",
        "tukaram-gatha.html", "artya-sangrah.html", "ekadashi-vrat.html", "dnyaneshwari.html",
        "eknathi-bhagvat.html", "nitya-pathan-stotra.html","madat.html", "shivlilamrut.html"
    ];

    var isExcluded = currentPath === "/" || currentPath.endsWith("/") || excludedPages.some(function(page) {
        return currentPath.indexOf(page) !== -1;
    });

    if (!isExcluded) {
        function loadFirebaseScript(src) {
            return new Promise(function (resolve, reject) {
                var script = document.createElement("script");
                script.onload = resolve;
                script.onerror = function () { reject(new Error("Could not load " + src)); };
                script.src = src;
                document.head.appendChild(script);
            });
        }

        loadFirebaseScript("https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js")
            .then(function () {
                return loadFirebaseScript("https://www.gstatic.com/firebasejs/8.10.1/firebase-database.js");
            })
            .then(function () {
                const firebaseConfig = {
                    apiKey: "AIzaSyBQTDVzvz5tFktEEsnPZQ6G_ADoxGL0ZW4",
                    authDomain: "santvani-48d18.firebaseapp.com",
                    databaseURL: "https://santvani-48d18-default-rtdb.firebaseio.com",
                    projectId: "santvani-48d18",
                    storageBucket: "santvani-48d18.firebasestorage.app",
                    messagingSenderId: "769467907364",
                    appId: "1:769467907364:web:4fe85b182eb43359f707b1",
                    measurementId: "G-D5XSFWVWTP"
                };

                if (!firebase.apps.length) {
                    firebase.initializeApp(firebaseConfig);
                }

                initSantvaniShareAndComments(loadFirebaseScript);
            }).catch(function (error) {
                console.error("Firebase comments could not initialize:", error);
            });
    }
});

function initSantvaniShareAndComments(loadFirebaseScript) {
    var db = firebase.database();
    var pageId = window.location.pathname.replace(/[^a-zA-Z0-9]/g, "_");
    var pageUrl = encodeURIComponent(window.location.href);
    var pageTitle = encodeURIComponent(document.title || "संतवाणी");

    var container = document.createElement("div");
    container.id = "santvani-interactive-block";
    container.style.cssText = "max-width: 850px; margin: 50px auto 30px auto; font-family: 'Plus Jakarta Sans', 'Poppins', sans-serif; color: #fff;";

    container.innerHTML = `
        <!-- SHARE BUTTONS SECTION -->
        <div style="background: #121212; border: 1px solid rgba(255, 183, 3, 0.3); border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">
            <h4 style="font-family: 'Rozha One', serif; font-size: 20px; color: #ffb703; margin: 0 0 15px 0; display: flex; align-items: center; gap: 8px;">
                🔗 हा लेख शेअर करा (Share Article)
            </h4>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <a href="https://api.whatsapp.com/send?text=${pageTitle}%20${pageUrl}" target="_blank" style="padding: 8px 16px; background: #25D366; color: #fff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">WhatsApp</a>
                <a href="https://www.facebook.com/sharer/sharer.php?u=${pageUrl}" target="_blank" style="padding: 8px 16px; background: #1877F2; color: #fff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">Facebook</a>
                <a href="https://telegram.me/share/url?url=${pageUrl}&text=${pageTitle}" target="_blank" style="padding: 8px 16px; background: #0088cc; color: #fff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">Telegram</a>
                <a href="https://twitter.com/intent/tweet?text=${pageTitle}&url=${pageUrl}" target="_blank" style="padding: 8px 16px; background: #1DA1F2; color: #fff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">X (Twitter)</a>
                <button id="copy-link-btn" style="padding: 8px 16px; background: #333; color: #ffb703; border: 1px solid #ffb703; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">📋 लिंक कॉपी करा</button>
            </div>
        </div>

        <!-- FIREBASE COMMENTS SECTION (PREMIUM LOOK) -->
        <div style="background: #121212; border: 1px solid rgba(255, 183, 3, 0.3); border-radius: 12px; padding: 25px; box-shadow: 0 4px 15px rgba(0,0,0,0.5);">
            <h3 style="font-family: 'Rozha One', serif; font-size: 22px; color: #ffb703; margin-top: 0; margin-bottom: 20px;">
                💬 प्रतिक्रिया व अभिप्राय (<span id="total-comments-count">0</span>)
            </h3>

            <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 25px;">
                <input type="text" id="fb-comment-name" aria-label="तुमचे नाव" maxlength="120" placeholder="तुमचे नाव *" style="padding: 12px; background: #1a1a1a; border: 1px solid #333; border-radius: 8px; color: #fff; font-size: 14px; outline: none;" onfocus="this.style.borderColor='#ffb703'" onblur="this.style.borderColor='#333'">
                <textarea id="fb-comment-text" aria-label="आपली प्रतिक्रिया किंवा विचार" maxlength="4000" rows="3" placeholder="आपली प्रतिक्रिया किंवा विचार लिहा..." style="padding: 12px; background: #1a1a1a; border: 1px solid #333; border-radius: 8px; color: #fff; font-size: 14px; outline: none; resize: vertical;" onfocus="this.style.borderColor='#ffb703'" onblur="this.style.borderColor='#333'"></textarea>
                <button id="fb-comment-btn" style="align-self: flex-start; padding: 10px 24px; background: #ffb703; color: #000; border: none; border-radius: 6px; font-weight: 600; cursor: pointer;">प्रतिक्रिया पाठवा</button>
            </div>

            <div id="fb-comments-status" role="status" style="color: #aaa; font-size: 13px;"></div>
            <div id="fb-comments-list" style="display: flex; flex-direction: column; gap: 20px;"></div>
        </div>
    `;

    var footer = document.querySelector("footer");
    if (footer) {
        footer.insertAdjacentElement('beforebegin', container);
    } else {
        document.body.appendChild(container);
    }

    document.getElementById("copy-link-btn").onclick = function() {
        navigator.clipboard.writeText(window.location.href).then(function() {
            var btn = document.getElementById("copy-link-btn");
            btn.innerText = "✅ लिंक कॉपी झाली!";
            setTimeout(function() { btn.innerText = "📋 लिंक कॉपी करा"; }, 2000);
        });
    };

    // 🔔 कमेंट करताना पुश नोटिफिकेशनची परवानगी मागणे
    function requestPushPrompt() {
        if (window.OneSignalDeferred) {
            OneSignalDeferred.push(function(OneSignal) {
                OneSignal.Notifications.requestPermission();
            });
        }
    }

    var commentsRef = db.ref("publicComments/" + pageId);
    var status = container.querySelector("#fb-comments-status");
    var commentButton = container.querySelector("#fb-comment-btn");
    var pendingReplies = new Set();
    var visitorSession;

    function ensureVisitor() {
        if (!visitorSession) {
            // Reading public comments does not require the Auth SDK.
            var authReady = typeof firebase.auth === "function" ? Promise.resolve() :
                loadFirebaseScript("https://www.gstatic.com/firebasejs/8.10.1/firebase-auth.js");
            visitorSession = authReady.then(function () {
                var auth = firebase.auth();
                if (auth.currentUser) return auth;
                return new Promise(function (resolve, reject) {
                    var unsubscribe = auth.onAuthStateChanged(function () {
                        unsubscribe();
                        resolve(auth);
                    }, reject);
                });
            }).then(function (auth) {
                if (!auth.currentUser) return auth.signInAnonymously();
            }).finally(function () { visitorSession = null; });
        }
        return visitorSession;
    }

    function displayCommentDate(record) {
        if (typeof record.timestamp === "number" && record.timestamp > 0) {
            return new Date(record.timestamp).toLocaleDateString("mr-IN", { day: "numeric", month: "long", year: "numeric" });
        }
        return typeof record.legacyTimestampLabel === "string" ? record.legacyTimestampLabel : "";
    }

    async function submitText(target, nameInput, textInput) {
        var name = nameInput.value.trim();
        var text = textInput.value.trim();
        if (!name || !text || name.length > 120 || text.length > 4000) {
            status.textContent = "नाव आणि मजकूर द्या. नाव १२० व मजकूर ४००० अक्षरांपर्यंत असावा.";
            return false;
        }
        status.textContent = "";
        requestPushPrompt();
        try {
            await ensureVisitor();
            await target.push({ name: name, text: text, timestamp: firebase.database.ServerValue.TIMESTAMP });
            return true;
        } catch (error) {
            status.textContent = "मजकूर पाठवता आला नाही. कृपया पुन्हा प्रयत्न करा.";
            return false;
        }
    }

    commentButton.onclick = async function () {
        var nameInput = container.querySelector("#fb-comment-name");
        var textInput = container.querySelector("#fb-comment-text");
        if (commentButton.disabled) return;
        commentButton.disabled = true;
        try {
            if (await submitText(commentsRef, nameInput, textInput)) {
                nameInput.value = "";
                textInput.value = "";
            }
        } finally {
            commentButton.disabled = false;
        }
    };

    commentsRef.on("value", function (snapshot) {
        var listContainer = document.getElementById("fb-comments-list");
        var countHeader = document.getElementById("total-comments-count");
        listContainer.innerHTML = "";

        if (!snapshot.exists()) {
            listContainer.innerHTML = "<p style='color: #777; font-size: 14px; margin: 0;'>पहिली प्रतिक्रिया देऊन सुरुवात करा!</p>";
            if(countHeader) countHeader.innerText = "0";
            return;
        }

        var totalCount = 0;

        snapshot.forEach(function (childSnapshot) {
            totalCount++;
            var commentKey = childSnapshot.key;
            var data = childSnapshot.val() || {};
            var name = String(data.name || "");

            var replyCount = 0;
            var replies = document.createDocumentFragment();

            if (data.replies) {
                var replyKeys = Object.keys(data.replies);
                replyCount = replyKeys.length;

                replyKeys.forEach(function (rKey) {
                    var reply = data.replies[rKey] || {};
                    var replyName = String(reply.name || "");
                    var isAdmin = reply.verifiedAdmin === true;
                    var replyCard = document.createElement("template");

                    replyCard.innerHTML = `
                        <div style="margin-top: 12px; display: flex; gap: 10px; align-items: flex-start;">
                            <div data-reply-initial style="width: 32px; height: 32px; background: ${isAdmin ? '#0284c7' : '#333'}; color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px; flex-shrink: 0; border: 1px solid #444;">
                                ${isAdmin ? '<i class="fa-solid fa-check"></i>' : ''}
                            </div>
                            <div style="flex: 1; background: #1a1a1a; padding: 10px 14px; border-radius: 8px; border-left: 3px solid ${isAdmin ? '#38bdf8' : '#ffb703'};">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                                    <strong style="color: ${isAdmin ? '#38bdf8' : '#ffb703'}; font-size: 13px; font-weight: 600;">
                                        ${isAdmin ? '<span style="background:#0284c7; color:#fff; font-size:9px; padding:1px 5px; border-radius:3px; margin-right:4px;">ADMIN</span>' : ''}<span data-reply-name></span>
                                    </strong>
                                    <span data-reply-time style="color: #666; font-size: 11px;"></span>
                                </div>
                                <div data-reply-text style="margin: 0; color: #e0e0e0; font-size: 13px; line-height: 1.5;"></div>
                                
                                <div style="display: flex; gap: 12px; margin-top: 6px;">
                                    <button data-reply-to style="background:none; border:none; color:#38bdf8; cursor:pointer; font-size:11px; padding:0; font-weight:600;">
                                        <i class="fa-regular fa-comment"></i> उत्तर द्या
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                    if (!isAdmin) replyCard.content.querySelector("[data-reply-initial]").textContent = replyName.charAt(0).toUpperCase() || "A";
                    replyCard.content.querySelector("[data-reply-name]").textContent = (isAdmin ? " " : "") + replyName;
                    replyCard.content.querySelector("[data-reply-time]").textContent = displayCommentDate(reply);
                    replyCard.content.querySelector("[data-reply-text]").textContent = String(reply.text || "");
                    replyCard.content.querySelector("[data-reply-to]").addEventListener("click", function () {
                        window.toggleReplyBox(commentKey, replyName);
                    });
                    replies.appendChild(replyCard.content);
                });
            }

            var commentBox = document.createElement("div");
            commentBox.style.cssText = "display: flex; gap: 12px; align-items: flex-start; padding: 14px; background: #181818; border-left: 4px solid #ffb703; border-radius: 8px;";
            
            var toggleRepliesBtn = "";
            if (replyCount > 0) {
                toggleRepliesBtn = `
                    <button data-comment-action="toggle" style="background:none; border:none; color:#38bdf8; font-size:12px; font-weight:700; cursor:pointer; margin-top:10px; display:flex; align-items:center; gap:5px; padding:0;">
                        <i class="fa-solid fa-caret-down"></i> <span data-comment-id="toggle-text-">▼ ${replyCount} उत्तरे पाहा</span>
                    </button>
                `;
            }

            commentBox.innerHTML = `
                <div data-comment-initial style="width: 38px; height: 38px; background: #262626; color: #ffb703; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 15px; flex-shrink: 0; border: 1px solid #333;">
                </div>
                <div style="flex: 1;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                        <strong data-comment-name style="color: #ffb703; font-size: 14px; font-weight: 600;"></strong>
                        <span data-comment-time style="color: #666; font-size: 12px;"></span>
                    </div>
                    <div data-comment-text style="margin: 0; color: #e0e0e0; font-size: 14px; line-height: 1.6; white-space: pre-wrap;"></div>
                    
                    <div style="display: flex; align-items: center; gap: 18px; margin-top: 8px; font-size: 12px; color: #888;">
                        <button data-comment-action="reply" style="background:none; border:none; color:#38bdf8; cursor:pointer; font-weight:600; font-size:12px; padding:0; display:flex; align-items:center; gap:4px;">
                            <i class="fa-regular fa-comment"></i> उत्तर द्या
                        </button>
                    </div>

                    <div data-comment-id="reply-input-box-" style="display: none; margin-top: 12px; background: #222; padding: 12px; border-radius: 8px; border: 1px solid #333;">
                        <input type="text" data-comment-id="reply-name-input-" aria-label="उत्तर देणाऱ्याचे नाव" maxlength="120" placeholder="तुमचे नाव *" style="width: 100%; padding: 8px 10px; background: #111; border: 1px solid #444; border-radius: 6px; color: #fff; font-size: 12px; margin-bottom: 8px; outline: none;">
                        <textarea data-comment-id="reply-text-input-" aria-label="उत्तराचा मजकूर" maxlength="4000" rows="2" placeholder="उत्तर लिहा..." style="width: 100%; padding: 8px 10px; background: #111; border: 1px solid #444; border-radius: 6px; color: #fff; font-size: 12px; outline: none; resize: vertical;"></textarea>
                        <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px;">
                            <button data-comment-action="cancel" style="padding: 5px 12px; background: #444; color: #ccc; border: none; border-radius: 4px; font-size: 11px; cursor: pointer;">रद्द करा</button>
                            <button data-comment-action="submit" style="padding: 5px 14px; background: #ffb703; color: #000; border: none; border-radius: 4px; font-weight: 700; font-size: 11px; cursor: pointer;">उत्तर पाठवा</button>
                        </div>
                    </div>

                    ${toggleRepliesBtn}

                    <div data-comment-id="replies-list-" style="display: none; padding-left: 10px; border-left: 2px solid #333; margin-top: 6px;">
                    </div>
                </div>
            `;
            commentBox.querySelector("[data-comment-initial]").textContent = name.charAt(0).toUpperCase() || "U";
            commentBox.querySelector("[data-comment-name]").textContent = name;
            commentBox.querySelector("[data-comment-time]").textContent = displayCommentDate(data);
            commentBox.querySelector("[data-comment-text]").textContent = String(data.text || "");
            commentBox.querySelectorAll("[data-comment-id]").forEach(function (element) {
                element.id = element.dataset.commentId + commentKey;
            });
            commentBox.querySelector("[data-comment-id=\"replies-list-\"]").appendChild(replies);

            var commentActions = {
                reply: function () { window.toggleReplyBox(commentKey, name); },
                cancel: function () { window.toggleReplyBox(commentKey); },
                submit: function () { submitUserReply(commentKey, commentBox); },
                toggle: function () { window.toggleRepliesContainer(commentKey); }
            };
            commentBox.querySelectorAll("[data-comment-action]").forEach(function (button) {
                button.addEventListener("click", commentActions[button.dataset.commentAction]);
            });
            listContainer.prepend(commentBox);
        });

        if (countHeader) countHeader.innerText = totalCount;
    }, function () {
        status.textContent = "प्रतिक्रिया सध्या उपलब्ध नाहीत.";
    });

    window.toggleReplyBox = function(key, tagUser) {
        var box = document.getElementById("reply-input-box-" + key);
        var textInput = document.getElementById("reply-text-input-" + key);
        if (box) {
            if (box.style.display === "none" || box.style.display === "") {
                box.style.display = "block";
                if (tagUser && textInput) {
                    textInput.value = "@" + tagUser + " ";
                    textInput.focus();
                }
            } else {
                box.style.display = "none";
            }
        }
    };

    window.toggleRepliesContainer = function(key) {
        var container = document.getElementById("replies-list-" + key);
        var textSpan = document.getElementById("toggle-text-" + key);
        if (container) {
            if (container.style.display === "none" || container.style.display === "") {
                container.style.display = "block";
                if (textSpan) textSpan.innerText = "▲ उत्तरे लपवा";
            } else {
                container.style.display = "none";
                if (textSpan) textSpan.innerText = "▼ उत्तरे पाहा";
            }
        }
    };

    async function submitUserReply(commentKey, commentBox) {
        if (pendingReplies.has(commentKey)) return;
        var nameInput = commentBox.querySelector("[data-comment-id=\"reply-name-input-\"]");
        var textInput = commentBox.querySelector("[data-comment-id=\"reply-text-input-\"]");
        var button = commentBox.querySelector("[data-comment-action=submit]");
        pendingReplies.add(commentKey);
        button.disabled = true;
        try {
            if (await submitText(commentsRef.child(commentKey).child("replies"), nameInput, textInput)) {
                nameInput.value = "";
                textInput.value = "";
                var box = document.getElementById("reply-input-box-" + commentKey);
                if (box) box.style.display = "none";
                var replies = document.getElementById("replies-list-" + commentKey);
                var toggleText = document.getElementById("toggle-text-" + commentKey);
                if (replies) replies.style.display = "block";
                if (toggleText) toggleText.textContent = "▲ उत्तरे लपवा";
            }
        } finally {
            pendingReplies.delete(commentKey);
            button.disabled = false;
        }
    }
}

(function() {
    if (document.head.querySelector('link[rel~="icon"][href="/favicon.ico"]')) return;
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.type = 'image/x-icon';
    favicon.href = '/favicon.ico';
    document.head.appendChild(favicon);
})();

(function() {
    if (santvaniNavigationOnly && !santvaniAnalyticsEnabled) return;
    if (document.head.querySelector('script[src="https://www.googletagmanager.com/gtag/js?id=G-YEN0M3VBYE"]')) return;
    var gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=G-YEN0M3VBYE';
    document.head.appendChild(gaScript);

    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;

    gtag('js', new Date());
    gtag('config', 'G-YEN0M3VBYE');
})();

// =========================================================
// 🔔 ONESIGNAL WEB PUSH NOTIFICATION SYSTEM (OFFSET FIXED)
// =========================================================
(function() {
    if (santvaniNavigationOnly) return;
    // 🎯 मोबाईल आणि डेस्कटॉप दोन्हीवर घंटी वर घेण्यासाठी CSS
    var style = document.createElement('style');
    style.innerHTML = `
        #onesignal-bell-container.onesignal-reset {
            bottom: 75px !important; /* बॉटम बारपासून वर उचलण्यासाठी */
            right: 15px !important;
            z-index: 999999 !important;
        }
    `;
    document.head.appendChild(style);

    var osScript = document.createElement('script');
    osScript.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
    osScript.defer = true;
    document.head.appendChild(osScript);

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    OneSignalDeferred.push(async function(OneSignal) {
        await OneSignal.init({
            appId: "55c5b921-8a05-48af-8db9-517f57cd3d45",
            // Keep the root worker URL for existing push subscriptions.
            serviceWorkerParam: { scope: "/push/onesignal/" },
            notifyButton: {
                enable: true,
                position: 'bottom-right'
            },
        });
    });
})();




document.addEventListener("DOMContentLoaded", function() {
    if (santvaniNavigationOnly) return;
    // १. सर्व भावार्थ थेट शो करा (Inline Style काढून टाका)
    document.querySelectorAll('[id^="bhavarth-text-"]').forEach(el => el.style.setProperty('display', 'block', 'important'));
    
    // २. 'भावार्थ पहा' हे टॉगल बटण पूर्णपणे लपवा
    document.querySelectorAll('[id^="toggle-btn-"]').forEach(el => el.style.setProperty('display', 'none', 'important'));
});
document.addEventListener("DOMContentLoaded", function () {
    if (santvaniNavigationOnly) return;
    // १. HTML मधील 'display: none' काढून भावार्थ १००% नेहमी दाखवा
    document.querySelectorAll('.bhavarth-text').forEach(function (el) {
        el.style.setProperty('display', 'block', 'important');
    });

    // २. 'भावार्थ पहा' हे बटण लपवा
    document.querySelectorAll('.toggle-view-btn').forEach(function (btn) {
        btn.style.setProperty('display', 'none', 'important');
    });
});


/* ==========================================================================
   AMAZON AFFILIATE SCRIPTS (AdSense Review Sathi Tatpurte Band Kele Ahe)
   Ekda AdSense Approve zale ki fakt he block comment kadha.
   ========================================================================== */

/*
(function () {
  const s1 = document.createElement("script");
  s1.src = "/affiliate_books_dataset.js";
  s1.onload = () => {
    const s2 = document.createElement("script");
    s2.src = "/affiliate-widget.js";
    document.body.appendChild(s2);
  };
  document.body.appendChild(s1);
})();
*/

// =========================================================
// 🙏 DESKTOP FLOATING 'मदत' BUTTON (BOTTOM-LEFT)
// =========================================================
(function () {
    if (santvaniNavigationOnly) return;
    // १. जर सध्याचे पान 'madat.html' असेल तर हे बटण दाखवू नका
    if (window.location.pathname.toLowerCase().indexOf("madat.html") !== -1) return;

    // २. स्टाईल जोडा (फक्त 769px पेक्षा मोठ्या म्हणजेच डेस्कटॉप स्क्रीनवर दिसेल)
    var style = document.createElement("style");
    style.innerHTML = `
        #sv-desktop-madat-btn {
            display: none;
        }
        @media (min-width: 769px) {
            #sv-desktop-madat-btn {
                display: flex;
                align-items: center;
                gap: 8px;
                position: fixed;
                bottom: 24px;
                left: 24px;
                z-index: 999998;
                background: linear-gradient(135deg, #ffb703, #fb8500);
                color: #0d0d0d;
                font-family: 'Poppins', sans-serif;
                font-size: 14px;
                font-weight: 700;
                padding: 10px 18px;
                border-radius: 50px;
                text-decoration: none;
                box-shadow: 0 4px 15px rgba(255, 183, 3, 0.35);
                border: 1px solid rgba(255, 255, 255, 0.2);
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }
            #sv-desktop-madat-btn:hover {
                transform: translateY(-3px);
                box-shadow: 0 6px 20px rgba(255, 183, 3, 0.55);
                color: #000;
            }
            #sv-desktop-madat-btn i {
                font-size: 16px;
            }
        }
    `;
    document.head.appendChild(style);

    // ३. बटण तयार करून पेजवर जोडा
    document.addEventListener("DOMContentLoaded", function () {
        if (document.getElementById("sv-desktop-madat-btn")) return;

        var btn = document.createElement("a");
        btn.id = "sv-desktop-madat-btn";
        btn.href = "/madat.html";
        btn.title = "संतवाणी डिजिटल साहित्य सेवेस मदत करा";
        btn.innerHTML = '<i class="fa-solid fa-hand-holding-heart"></i><span>मदत करा</span>';

        document.body.appendChild(btn);
    });
})();
