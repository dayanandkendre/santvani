const requests = new Map();

export function loadJson(path) {
    if (!requests.has(path)) requests.set(path, fetch(path).then(response => {
        if (!response.ok) throw new Error(`Data unavailable: ${path}`);
        return response.json();
    }).catch(error => {
        requests.delete(path);
        throw error;
    }));
    return requests.get(path);
}
