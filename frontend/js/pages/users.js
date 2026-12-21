/**
 * Users page (admin only; the router and the backend both check the role).
 * Add, edit (including role) and delete users.
 */
Pages.users = {
  users: [],

  init() {
    $("#users-add-btn").on("click", () => this.openForm(null));
    $("#users-table").on("click", ".user-edit-btn", (event) => {
      const id = Number($(event.currentTarget).data("id"));
      this.openForm(this.users.find((u) => u.id === id));
    });
    $("#users-table").on("click", ".user-delete-btn", (event) => this.deleteUser(Number($(event.currentTarget).data("id"))));
    $("#user-form").on("submit", (event) => {
      event.preventDefault();
      this.save();
    });
  },

  load() {
    Api.get("/users").done((users) => {
      this.users = users;
      this.render();
    });
  },

  render() {
    const myId = Auth.user().id;
    $("#users-table").html(this.users.map((user) => `
      <tr>
        <td>${UI.escape(user.first_name)} ${UI.escape(user.last_name)}${user.id === myId ? ' <span class="text-muted small">(you)</span>' : ""}</td>
        <td>${UI.escape(user.email)}</td>
        <td><span class="badge ${user.role === "admin" ? "bg-warning text-dark" : "bg-info text-dark"}">${UI.escape(user.role)}</span></td>
        <td>${UI.date(user.created_at)}</td>
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-secondary user-edit-btn" data-id="${user.id}" aria-label="Edit"><i class="bi bi-pencil"></i></button>
          ${user.id !== myId ? `<button class="btn btn-sm btn-outline-danger user-delete-btn" data-id="${user.id}" aria-label="Delete"><i class="bi bi-trash"></i></button>` : ""}
        </td>
      </tr>`).join(""));
  },

  openForm(user) {
    UI.hideError("#user-form-error");
    $("#user-form")[0].reset();
    $("#user-id").val(user ? user.id : "");
    $("#userModalLabel").text(user ? "Edit user" : "Add user");
    $("#user-password-help").text(user ? "Leave empty to keep the current password." : "At least 6 characters.");
    if (user) {
      $("#user-first").val(user.first_name);
      $("#user-last").val(user.last_name);
      $("#user-email").val(user.email);
      $("#user-role").val(user.role);
    }
    bootstrap.Modal.getOrCreateInstance("#userModal").show();
  },

  save() {
    UI.hideError("#user-form-error");
    const id = $("#user-id").val();
    const data = UI.formData("#user-form");
    if (id && data.password === "") {
      delete data.password; // keep the current password
    }

    (id ? Api.put(`/users/${id}`, data) : Api.post("/users", data))
      .done((user) => {
        bootstrap.Modal.getInstance("#userModal").hide();
        UI.toast(id ? "User updated." : "User added.");
        if (user.id === Auth.user().id) {
          Auth.updateUser(user); // the admin edited their own account
        }
        this.load();
      })
      .fail((xhr) => UI.showError("#user-form-error", xhr));
  },

  deleteUser(id) {
    const user = this.users.find((u) => u.id === id);
    if (!confirm(`Delete ${user.first_name} ${user.last_name}? Their loans and reviews will be deleted too.`)) {
      return;
    }
    Api.delete(`/users/${id}`)
      .done(() => {
        UI.toast("User deleted.");
        this.load();
      })
      .fail((xhr) => xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  }
};
