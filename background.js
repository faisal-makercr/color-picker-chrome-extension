const api = typeof browser !== "undefined" ? browser : chrome;
if(typeof browser !== "undefined") {
    browser.runtime.onMessage.addListener((message)=> {
        if (message.type !== "COLOR_PICKED") {
            return;
        }
        if (!/^#[0-9a-f]{6}$/i.test(message.hex)){
            return Promise.resolve({
                ok: false,
                error: "Invalid Color"
            });
        }
        return brower.storage.local.set({
            lastColor: message.hex
        }).then(()=>({
            ok: true
        })).catch(error => ({
            ok:false,
            error: error.message
        }));
    });
}
else {
    chrome.runtime.onMessage.addListener(
        (message, sender, sendResponse)=> {
            if (message.type !== "COLOR_PICKED") {
                return;
            }
            if (!/^#[0-9a-f]{6}$/i.test(message.hex)){
                sendResponse({
                    ok: false,
                    error: "invalid color"
                });
                return;
            }
            
        }
    )
}