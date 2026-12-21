/**
 * Loans page.
 *   admin  -> all loans (GET /loans): new loan, change due date, mark returned, delete
 *   member -> only own loans (GET /users/me/loans), read-only
 */
Pages.loans = {
  loans: [],
  status: "",

  init() {
    $("#loans-status-filter").on("click", "button", (event) => {
      this.status = $(event.currentTarget).data("status");
      $("#loans-status-filter .nav-link").removeClass("active");
      $(event.currentTarget).addClass("active");
      this.render();
    });

    $("#loans-add-btn").on("click", () => this.openForm());
    $("#loan-form").on("submit", (event) => {
      event.preventDefault();
      this.save();
    });

    $("#loans-table").on("click", ".loan-return-btn", (event) => this.returnLoan(Number($(event.currentTarget).data("id"))));
    $("#loans-table").on("click", ".loan-delete-btn", (event) => this.deleteLoan(Number($(event.currentTarget).data("id"))));
    $("#loans-table").on("click", ".loan-due-btn", (event) => this.openDueDate(Number($(event.currentTarget).data("id"))));
    $("#due-date-form").on("submit", (event) => {
      event.preventDefault();
      this.saveDueDate();
    });
  },

  load() {
    const url = Auth.isAdmin() ? "/loans" : "/users/me/loans";
    Api.get(url).done((loans) => {
      this.loans = loans;
      this.render();
    });
  },

  render() {
    const isAdmin = Auth.isAdmin();
    const loans = this.status ? this.loans.filter((l) => l.status === this.status) : this.loans;

    if (loans.length === 0) {
      $("#loans-table").html(UI.emptyRow(7, "No loans found."));
      return;
    }

    $("#loans-table").html(loans.map((loan) => `
      <tr>
        <td><a href="#book-details?id=${loan.book_id}">${UI.escape(loan.book_title)}</a></td>
        ${isAdmin ? `<td>${UI.escape(loan.user_name)}</td>` : ""}
        <td>${UI.date(loan.loan_date)}</td>
        <td>${UI.date(loan.due_date)}</td>
        <td>${UI.date(loan.return_date)}</td>
        <td>${UI.loanStatusBadge(loan.status)}</td>
        ${isAdmin ? `
        <td class="text-end text-nowrap">
          ${loan.status !== "returned" ? `
            <button class="btn btn-sm btn-outline-success loan-return-btn" data-id="${loan.id}">Mark returned</button>
            <button class="btn btn-sm btn-outline-secondary loan-due-btn" data-id="${loan.id}" aria-label="Change due date"><i class="bi bi-calendar"></i></button>` : ""}
          <button class="btn btn-sm btn-outline-danger loan-delete-btn" data-id="${loan.id}" aria-label="Delete"><i class="bi bi-trash"></i></button>
        </td>` : ""}
      </tr>`).join(""));
  },

  openForm() {
    UI.hideError("#loan-form-error");
    $("#loan-form")[0].reset();

    // Fill both lists first, then open the modal
    $.when(Api.get("/books"), Api.get("/users")).done((booksResult, usersResult) => {
      const books = booksResult[0].filter((b) => b.available_copies > 0);
      const members = usersResult[0];
      UI.fillSelect("#loan-book", books, (b) => `${b.title} (${b.available_copies} available)`, "Choose a book");
      UI.fillSelect("#loan-user", members, (u) => `${u.first_name} ${u.last_name} (${u.email})`, "Choose a member");
      bootstrap.Modal.getOrCreateInstance("#loanModal").show();
    });
  },

  save() {
    UI.hideError("#loan-form-error");
    const data = UI.formData("#loan-form");
    // Empty dates are not sent, so the backend uses today and the default loan period
    if (!data.loan_date) delete data.loan_date;
    if (!data.due_date) delete data.due_date;

    Api.post("/loans", data)
      .done(() => {
        bootstrap.Modal.getInstance("#loanModal").hide();
        UI.toast("Loan created.");
        this.load();
      })
      .fail((xhr) => UI.showError("#loan-form-error", xhr));
  },

  returnLoan(id) {
    Api.put(`/loans/${id}/return`, {})
      .done(() => {
        UI.toast("The book was returned.");
        this.load();
      })
      .fail((xhr) => xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  },

  openDueDate(id) {
    const loan = this.loans.find((l) => l.id === id);
    UI.hideError("#due-date-error");
    $("#due-date-loan-id").val(id);
    $("#due-date-input").val(loan.due_date);
    bootstrap.Modal.getOrCreateInstance("#dueDateModal").show();
  },

  saveDueDate() {
    UI.hideError("#due-date-error");
    const id = $("#due-date-loan-id").val();
    Api.put(`/loans/${id}`, { due_date: $("#due-date-input").val() })
      .done(() => {
        bootstrap.Modal.getInstance("#dueDateModal").hide();
        UI.toast("Due date changed.");
        this.load();
      })
      .fail((xhr) => UI.showError("#due-date-error", xhr));
  },

  deleteLoan(id) {
    const loan = this.loans.find((l) => l.id === id);
    if (!confirm(`Delete the loan of "${loan.book_title}" (${loan.user_name})?`)) {
      return;
    }
    Api.delete(`/loans/${id}`)
      .done(() => {
        UI.toast("Loan deleted.");
        this.load();
      })
      .fail((xhr) => xhr.status !== 403 && UI.toast(UI.errorMessage(xhr), "danger"));
  }
};
