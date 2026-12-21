/**
 * Categories page.
 *   everyone -> list with the number of books (a click shows the books of the category)
 *   admin    -> add, edit, delete
 */
Pages.categories = {
  categories: [],

  init() {
    $("#categories-add-btn").on("click", () => this.openForm(null));
    $("#categories-table").on("click", ".category-edit-btn", (event) => {
      const id = Number($(event.currentTarget).data("id"));
      this.openForm(this.categories.find((c) => c.id === id));
    });
    $("#categories-table").on("click", ".category-delete-btn", (event) => {
      this.deleteCategory(Number($(event.currentTarget).data("id")));
    });
    $("#category-form").on("submit", (event) => {
      event.preventDefault();
      this.save();
    });
  },

  load() {
    Api.get("/categories").done((categories) => {
      this.categories = categories;
      this.render();
    });
  },

  render() {
    const isAdmin = Auth.isAdmin();
    if (this.categories.length === 0) {
      $("#categories-table").html(UI.emptyRow(4, "No categories yet."));
      return;
    }
    $("#categories-table").html(this.categories.map((category) => `
      <tr>
        <td><a href="#books?category_id=${category.id}">${UI.escape(category.name)}</a></td>
        <td>${UI.escape(category.description || "-")}</td>
        <td>${category.book_count}</td>
        ${isAdmin ? `
        <td class="text-end text-nowrap">
          <button class="btn btn-sm btn-outline-secondary category-edit-btn" data-id="${category.id}" aria-label="Edit"><i class="bi bi-pencil"></i></button>
          <button class="btn btn-sm btn-outline-danger category-delete-btn" data-id="${category.id}" aria-label="Delete"><i class="bi bi-trash"></i></button>
        </td>` : ""}
      </tr>`).join(""));
  },

  openForm(category) {
    UI.hideError("#category-form-error");
    $("#category-form")[0].reset();
    $("#category-id").val(category ? category.id : "");
    $("#categoryModalLabel").text(category ? "Edit category" : "Add category");
    if (category) {
      $("#category-name").val(category.name);
      $("#category-description").val(category.description);
    }
    bootstrap.Modal.getOrCreateInstance("#categoryModal").show();
  },

  save() {
    UI.hideError("#category-form-error");
    const id = $("#category-id").val();
    const data = UI.formData("#category-form");

    (id ? Api.put(`/categories/${id}`, data) : Api.post("/categories", data))
      .done(() => {
        bootstrap.Modal.getInstance("#categoryModal").hide();
        UI.toast(id ? "Category updated." : "Category added.");
        this.load();
      })
      .fail((xhr) => UI.showError("#category-form-error", xhr));
  },

  deleteCategory(id) {
    const category = this.categories.find((c) => c.id === id);
    if (!confirm(`Delete the category "${category.name}"? Its books will stay, without a category.`)) {
      return;
    }
    Api.delete(`/categories/${id}`)
      .done(() => {
        UI.toast("Category deleted.");
        this.load();
      })
      .fail((xhr) => xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  }
};
