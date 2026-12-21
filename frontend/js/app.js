/**
 * Simple hash-based SPA router.
 *
 * 1. When the page is first launched, every HTML template from views/ is
 *    loaded ONCE (AJAX) and placed into <main id="app"> as a hidden <section>.
 * 2. The URL hash decides which section is visible, e.g. #books or #book-details?id=3.
 *    Changing the hash only shows/hides sections - no page reload.
 * 3. Every page has an object in Pages (js/pages/*.js):
 *      init()       - runs once, binds the buttons and forms
 *      load(params) - runs every time the page is opened, loads the data from the API
 */
const Pages = {};

const Router = {
  // All pages the application knows about (file name in views/ = route name)
  routes: [
    "login", "register", "dashboard",
    "books", "book-details", "authors", "categories",
    "loans", "reviews", "users", "profile"
  ],

  // Pages that work without logging in (shown without the navbar/footer)
  publicPages: ["login", "register"],

  // Pages only for admins
  adminPages: ["users"],

  defaultRoute: "dashboard",

  init() {
    this.loadAllViews().then(() => {
      Object.values(Pages).forEach((page) => page.init && page.init());
      $(window).on("hashchange", () => this.showView());
      this.showView();
    });
  },

  // Load every view once and keep it in the DOM
  loadAllViews() {
    const requests = this.routes.map((route) =>
      $.get(`views/${route}.html`)
        .then((html) => {
          $("#app").append(`<section id="view-${route}" class="spa-view" style="display:none">${html}</section>`);
        })
        .catch(() => {
          $("#app").append(`<section id="view-${route}" class="spa-view" style="display:none">
            <div class="alert alert-danger">Page could not be loaded.</div></section>`);
        })
    );
    return Promise.all(requests);
  },

  /** "#book-details?id=3" -> { route: "book-details", params: { id: "3" } } */
  parseHash() {
    const [name, query] = window.location.hash.replace("#", "").split("?");
    const route = this.routes.includes(name) ? name : this.defaultRoute;
    const params = Object.fromEntries(new URLSearchParams(query || ""));
    return { route, params };
  },

  // Show the section for the current hash and hide the others
  showView() {
    const { route, params } = this.parseHash();
    const isPublic = this.publicPages.includes(route);

    // Guards: not logged in -> login page; already logged in -> no login/register page
    if (!isPublic && !Auth.isLoggedIn()) {
      window.location.hash = "#login";
      return;
    }
    if (isPublic && Auth.isLoggedIn()) {
      window.location.hash = "#dashboard";
      return;
    }
    if (this.adminPages.includes(route) && !Auth.isAdmin()) {
      UI.toast("This page is available only to administrators.", "danger");
      window.location.hash = "#dashboard";
      return;
    }

    // Close a modal that is still open (e.g. the user was sent to the login page while editing)
    document.querySelectorAll(".modal.show").forEach((modal) => bootstrap.Modal.getInstance(modal).hide());

    $(".spa-view").hide();
    $(`#view-${route}`).show();

    // Hide navigation on login/register
    $("#main-nav, #main-footer").toggle(!isPublic);
    Auth.applyRoleUI();

    // Highlight the active link in the navbar
    $("#main-nav .nav-link").removeClass("active");
    $(`#main-nav .nav-link[href="#${route}"]`).addClass("active");

    // Close the mobile menu after a link is clicked
    const menu = document.getElementById("navMenu");
    if (menu && menu.classList.contains("show")) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }

    window.scrollTo(0, 0);

    // Load the page's data from the API
    if (Pages[route] && Pages[route].load) {
      Pages[route].load(params);
    }
  }
};

$(document).ready(() => {
  $("#logout-link").on("click", (event) => {
    event.preventDefault();
    Auth.logout();
    UI.toast("You have been logged out.", "info");
  });
  Router.init();
});
