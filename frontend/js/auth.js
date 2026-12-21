/**
 * Keeps the JWT token and the logged-in user in localStorage,
 * so the user stays logged in after a page refresh.
 */
const Auth = {
  token() {
    return localStorage.getItem("token");
  },

  user() {
    return JSON.parse(localStorage.getItem("user") || "null");
  },

  isLoggedIn() {
    return this.token() !== null;
  },

  isAdmin() {
    const user = this.user();
    return user !== null && user.role === "admin";
  },

  save(token, user) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
  },

  /** Called after the profile is changed, so the navbar shows the new name */
  updateUser(user) {
    localStorage.setItem("user", JSON.stringify(user));
    this.applyRoleUI();
  },

  clear() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  },

  logout() {
    this.clear();
    window.location.hash = "#login";
  },

  /**
   * Shows or hides parts of the page by role:
   *   class="admin-only"  -> visible only to admins
   *   class="member-only" -> visible only to members
   * Hiding is only for a clean UI; the backend checks the role on every request (403).
   */
  applyRoleUI() {
    const user = this.user();
    const isAdmin = this.isAdmin();
    $(".admin-only").toggleClass("d-none", !isAdmin);
    $(".member-only").toggleClass("d-none", isAdmin);
    $("#nav-user-name").text(user ? `${user.first_name} ${user.last_name}` : "");
    $("#nav-user-role").text(user ? user.role : "");
  }
};
