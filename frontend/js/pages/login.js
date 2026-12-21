/**
 * Login page: POST /auth/login -> save the token -> open the dashboard
 */
Pages.login = {
  init() {
    $("#login-form").on("submit", (event) => {
      event.preventDefault();
      UI.hideError("#login-error");

      Api.post("/auth/login", UI.formData("#login-form"))
        .done((response) => {
          Auth.save(response.token, response.user);
          $("#login-form")[0].reset();
          UI.toast(`Welcome, ${response.user.first_name}!`);
          window.location.hash = "#dashboard";
        })
        .fail((xhr) => UI.showError("#login-error", xhr));
    });
  },

  load(params) {
    UI.hideError("#login-error");
    if (params.email) {
      $("#login-email").val(params.email); // after registration
    }
  }
};
