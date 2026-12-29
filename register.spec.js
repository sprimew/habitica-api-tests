const { test, expect } = require('@playwright/test');
const { RegisterPage } = require('./RegisterPage');
const u = () => 'dasha_' + Date.now() + '_' + Math.floor(Math.random() * 1000) + '@sibsau.ru';

test.describe('ЛР3. UI-тесты Habitica Web', () => {
  test('1. Успешная регистрация (Smoke / Positive)', async ({ page }) => {
    const rp = new RegisterPage(page), e = u();
    await rp.open(); await rp.register({ email: e, password: 'Password123', confirm: 'Password123', agree: true });
    await expect(rp.dashboard).toBeVisible(); await expect(rp.welcomeTitle).toContainText(e);
  });
  test('2. Пустой email (Negative)', async ({ page }) => {
    const rp = new RegisterPage(page); await rp.open();
    await rp.register({ email: '', password: 'Password123', confirm: 'Password123', agree: true });
    await expect(rp.errorMsg).toHaveText('Введите email');
  });
  test('3. Email без @ (Negative)', async ({ page }) => {
    const rp = new RegisterPage(page); await rp.open();
    await rp.register({ email: 'dasha.sibsau.ru', password: 'Password123', confirm: 'Password123', agree: true });
    await expect(rp.errorMsg).toHaveText('Некорректный формат email');
  });
  test('4. Короткий пароль — 7 символов (Boundary)', async ({ page }) => {
    const rp = new RegisterPage(page); await rp.open();
    await rp.register({ email: u(), password: 'Pass123', confirm: 'Pass123', agree: true });
    await expect(rp.errorMsg).toHaveText('Пароль должен быть от 8 до 64 символов');
  });
  test('5. Пароли не совпадают (Negative)', async ({ page }) => {
    const rp = new RegisterPage(page); await rp.open();
    await rp.register({ email: u(), password: 'Password123', confirm: 'Password999', agree: true });
    await expect(rp.errorMsg).toHaveText('Пароли не совпадают');
  });
  test('6. Повторная регистрация email (Negative)', async ({ page }) => {
    const rp = new RegisterPage(page), e = u();
    await rp.open(); await rp.register({ email: e, password: 'Password123', confirm: 'Password123', agree: true });
    await expect(rp.dashboard).toBeVisible();
    await rp.open(); await rp.register({ email: e, password: 'Password123', confirm: 'Password123', agree: true });
    await expect(rp.errorMsg).toHaveText('Пользователь с таким email уже существует');
  });
  test('7. SQL-инъекция и XSS в email (Security)', async ({ page }) => {
    const rp = new RegisterPage(page); await rp.open();
    await rp.register({ email: "' OR '1'='1<script>alert(1)</script>", password: 'Password123', confirm: 'Password123', agree: true });
    await expect(rp.errorMsg).toHaveText('Некорректный формат email');
  });
  test('8. Границы пароля: 8, 64 и 65 символов (Boundary)', async ({ page }) => {
    const rp = new RegisterPage(page);
    await rp.open(); await rp.register({ email: u(), password: 'A'.repeat(8), confirm: 'A'.repeat(8), agree: true }); await expect(rp.dashboard).toBeVisible();
    await rp.open(); await rp.register({ email: u(), password: 'B'.repeat(64), confirm: 'B'.repeat(64), agree: true }); await expect(rp.dashboard).toBeVisible();
    await rp.open(); await rp.register({ email: u(), password: 'C'.repeat(65), confirm: 'C'.repeat(65), agree: true }); await expect(rp.errorMsg).toHaveText('Пароль должен быть от 8 до 64 символов');
  });
  test('9. Добавление привычки после регистрации (E2E)', async ({ page }) => {
    const rp = new RegisterPage(page); await rp.open();
    await rp.register({ email: u(), password: 'Password123', confirm: 'Password123', agree: true });
    await rp.addHabit('Почитать 30 минут'); await expect(rp.habitsList).toContainText('Почитать 30 минут (+10 XP)');
  });
});
