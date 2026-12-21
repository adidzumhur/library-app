/**
 * Registration page: POST /auth/register -> go to the login page with the email filled in
 */
Pages.register = {
  init() {
    $("#register-form").on("submit", (event) => {
      event.preventDefault();
      UI.hideError("#register-error");

      const data = UI.formData("#register-form");
      if (data.password !== $("#reg-password-confirm").val()) {
        $("#register-error").removeClass("d-none").text("The passwords do not match.");
        return;
      }

      Api.post("/auth/register", data)
        .done((user) => {
          $("#register-form")[0].reset();
          UI.toast("Your account has been created. You can sign in now.");
          window.location.hash = "#login?email=" + encodeURIComponent(user.email);
        })
        .fail((xhr) => UI.showError("#register-error", xhr));
    });
  },

  load() {
    UI.hideError("#register-error");
  }
};
