const isFirefox = typeof browser !== "undefined";
const api = isFirefox ? browser : chrome;
const saveColor = message =>
    api.storage.local.set({
        lastColor: message.hex
    });
    const validColor = hex =>
        /^#[0-9a-f]{6}$/i.test(hex);
    const handleMessage = message =>
        message.type === "COLOR_PICKED" && validColor(message.hex)
    ? saveColor(message).then(() =>({ 
        ok: true}))
        : Promise.resolve({ok: false});
        const chromeListener = (message, sender, sendResponse) =>
            message.type === "COLOR_PICKED"
        ? saveColor(message)
        .then(() => sendResponse({ ok: true}))
        .catch(error => sendResponse({
            ok: false,
            error: error.message
        })) || true:false;

        const firefoxListener = message =>
            handleMessage(message);
        isFirefox 
        ? api.runtime.onMessage.addListener(firefoxListener)
        : api.runtime.onMessage.addListner(chromeListener);