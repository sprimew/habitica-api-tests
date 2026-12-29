class RegisterPage {
  constructor(p) {
    this.page = p;
    this.emailInput = p.getByTestId('email-input');
    this.passwordInput = p.getByTestId('password-input');
    this.confirmInput = p.getByTestId('confirm-input');
    this.agreeCheckbox = p.getByTestId('agree-checkbox');
    this.registerBtn = p.getByTestId('register-btn');
    this.errorMsg = p.getByTestId('error-msg');
    this.dashboard = p.getByTestId('dashboard');
    this.welcomeTitle = p.getByTestId('welcome-title');
    this.habitInput = p.getByTestId('habit-input');
    this.addHabitBtn = p.getByTestId('add-habit-btn');
    this.habitsList = p.getByTestId('habits-list');
  }
  async open() { await this.page.goto('/'); }
  async register({ email = '', password = '', confirm = '', agree = true }) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.confirmInput.fill(confirm);
    if (agree) await this.agreeCheckbox.check(); else await this.agreeCheckbox.uncheck();
    await this.registerBtn.click();
  }
  async addHabit(t) { await this.habitInput.fill(t); await this.addHabitBtn.click(); }
}
module.exports = { RegisterPage };
