const listeners = {};

function on(eventName, handler) {
    if (!listeners[eventName]) {
        listeners[eventName] = [];
    }
    listeners[eventName].push(handler);
}

function emit(eventName, detail) {
    const handlers = listeners[eventName] || [];
    handlers.forEach((handler) => handler(detail));
}