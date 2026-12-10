window.TeamCenterAPI = (() => {
  const BASE_URL = 'https://script.google.com/macros/s/AKfycbzGQTwDcbPkm5J_QVqrJjVMyGa2wr-1_redtcJifQvKM7kNWItgF0lMq_JQbji5MkCC/exec';

  async function parseResponse(response) {
    const raw = await response.text();
    let payload;

    try {
      payload = JSON.parse(raw);
    } catch (error) {
      const isHtml = /^\s*</.test(raw);
      if (isHtml) {
        throw new Error(
          'La Web App Apps Script ha restituito una pagina HTML. ' +
          'Verifica di aver aggiornato la distribuzione Apps Script esistente e i relativi permessi di accesso.'
        );
      }
      throw new Error('Risposta API non valida: ' + raw.slice(0, 180));
    }

    if (!payload || payload.successo !== true) {
      throw new Error(payload?.errore || 'Risposta API non valida');
    }

    return payload.dati;
  }

  const REQUEST_TIMEOUT_MS = 12000;

  async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } catch (error) {
      if (error?.name === 'AbortError') throw new Error('API non raggiungibile entro ' + Math.round(timeoutMs / 1000) + ' secondi');
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async function request(action, params = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    const url = new URL(BASE_URL);
    url.searchParams.set('action', action);

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value) !== '') {
        url.searchParams.set(key, String(value));
      }
    });

    const response = await fetchWithTimeout(url.toString(), {
      method: 'GET',
      cache: 'no-store',
      redirect: 'follow'
    }, timeoutMs);

    if (!response.ok) {
      throw new Error(`API non raggiungibile (${response.status})`);
    }

    return parseResponse(response);
  }

  async function requestPost(action, params = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    const body = new URLSearchParams();
    body.set('action', action);

    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        body.set(key, String(value));
      }
    });

    const response = await fetchWithTimeout(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
      },
      body: body.toString(),
      cache: 'no-store',
      redirect: 'follow'
    }, timeoutMs);

    if (!response.ok) {
      throw new Error(`API non raggiungibile (${response.status})`);
    }

    return parseResponse(response);
  }

  return Object.freeze({
    baseUrl: BASE_URL,
    ping: () => request('ping'),
    getMaster: () => request('master'),
    loginAdmin: password => request('loginAdmin', { password }),
    loginDeveloper: password => request('loginDeveloper', { password }),
    verificaSessioneDeveloper: token => request('verificaSessioneDeveloper', { token }),
    logoutDeveloper: token => request('logoutDeveloper', { token }),
    getGraphicsStudio: token => requestPost('getGraphicsStudio', { token }, 60000),
    loginSquadra: (idSquadra, password) => request('loginSquadra', { idSquadra, password }),
    verificaSessioneSquadra: token => request('verificaSessioneSquadra', { token }),
    logoutSquadra: token => request('logoutSquadra', { token }),
    verificaSessioneAdmin: token => request('verificaSessioneAdmin', { token }),
    logoutAdmin: token => request('logoutAdmin', { token }),
    saveMaster: (data, token) => request('salvaMaster', { ...data, token }),
    getLogo: () => request('logo'),
    getSquadre: () => request('squadre'),
    getGiocatori: idSquadra => request('giocatori', { idSquadra }),
    saveGiocatore: data => request('salvaGiocatore', data),
    deleteGiocatore: data => request('eliminaGiocatore', data),
    getStaff: () => request('staff'),
    saveStaff: data => request('salvaStaff', data),
    getAllenamenti: () => request('allenamenti'),
    saveAllenamento: data => request('salvaAllenamento', data),
    generateTrainingReport: (data, token) => request('reportAllenamenti', { ...data, token }, 60000),
    generateCallupReport: (data, token) => request('reportConvocazioni', { ...data, token }, 60000),
    generateMatchReport: (data, token) => request('reportMatch', { ...data, token }, 60000),
    getConvocazioni: () => request('convocazioni'),
    saveConvocazione: data => request('salvaConvocazione', data),
    getMatch: () => request('match'),
    saveMatch: data => requestPost('salvaMatch', data)
  });
})();
