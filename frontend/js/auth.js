const Auth = (() => {
  const TOKEN_KEY = 'token';
  const USER_KEY  = 'user';

  function saveSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function getToken()    { return localStorage.getItem(TOKEN_KEY); }
  function getUser()     {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); }
    catch { return null; }
  }
  function isLoggedIn()  { return !!getToken(); }

  async function register(username, email, password) {
    const { data } = await authAPI.register({ username, email, password });
    saveSession(data.token, data.user);
    return data.user;
  }

  async function login(email, password) {
    const { data } = await authAPI.login({ email, password });
    saveSession(data.token, data.user);
    return data.user;
  }

  function logout() {
    clearSession();
    window.dispatchEvent(new CustomEvent('auth:logout'));
  }

  async function forgotPassword(email) {
    return authAPI.forgot(email);
  }

  async function resetPassword(token, newPassword) {
    return authAPI.reset(token, newPassword);
  }

  return { register, login, logout, forgotPassword, resetPassword, isLoggedIn, getUser };
})();