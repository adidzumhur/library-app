/**
 * Profile page of the logged-in user (any role).
 * GET /users/me, PUT /users/me (the role cannot be changed here), GET /users/me/loans
 */
Pages.profile = {
  init() {
    $("#profile-form").on("submit", (event) => {
      event.preventDefault();
      this.save();
    });
  },

  load() {
    UI.hideError("#profile-error");
    $("#profile-password").val("");

    Api.get("/users/me").done((user) => {
      $("#profile-first").val(user.first_name);
      $("#profile-last").val(user.last_name);
      $("#profile-email").val(user.email);
      $("#profile-role").text(user.role);
      $("#profile-since").text(UI.date(user.created_at));
    });

    Api.get("/users/me/loans").done((loans) => {
      $("#profile-loans").html(loans.length === 0 ? UI.emptyRow(3, "You have not borrowed any books yet.") : loans.map((loan) => `
        <tr>
          <td><a href="#book-details?id=${loan.book_id}">${UI.escape(loan.book_title)}</a></td>
          <td>${UI.date(loan.due_date)}</td>
          <td>${UI.loanStatusBadge(loan.status)}</td>
        </tr>`).join(""));
    });
  },

  save() {
    UI.hideError("#profile-error");
    const data = UI.formData("#profile-form");
    if (data.password === "") {
      delete data.password;
    }

    Api.put("/users/me", data)
      .done((user) => {
        Auth.updateUser(user);
        $("#profile-password").val("");
        UI.toast("Your profile has been updated.");
      })
      .fail((xhr) => UI.showError("#profile-error", xhr));
  }
};
