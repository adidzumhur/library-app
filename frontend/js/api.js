/**
 * Every call to the backend goes through Api.request().
 *
 * - sends the JWT token in the header: Authorization: Bearer <token>
 * - 401 (missing/expired token): logs the user out and opens the login page
 * - 403 (wrong role): shows a message
 *
 * Usage: Api.get("/books").done((books) => ...).fail((xhr) => ...);
 */
const API_URL = "../backend"; // frontend/ and backend/ are next to each other

const Api = {
  request(method, path, data = null) {
    const headers = {};
    if (Auth.isLoggedIn()) {
      headers.Authorization = "Bearer " + Auth.token();
    }

    return $.ajax({
      url: API_URL + path,
      method: method,
      headers: headers,
      contentType: "application/json",
      data: data !== null ? JSON.stringify(data) : undefined,
      dataType: "json"
    }).fail((xhr) => {
      // A wrong password on the login page is also 401, but that is shown in the login form
      if (xhr.status === 401 && !path.startsWith("/auth/")) {
        Auth.clear();
        UI.toast(UI.errorMessage(xhr), "warning");
        window.location.hash = "#login";
      } else if (xhr.status === 403) {
        UI.toast(UI.errorMessage(xhr), "danger");
      }
    });
  },

  get(path) {
    return this.request("GET", path);
  },

  post(path, data) {
    return this.request("POST", path, data);
  },

  put(path, data) {
    return this.request("PUT", path, data);
  },

  delete(path) {
    return this.request("DELETE", path);
  }
};
