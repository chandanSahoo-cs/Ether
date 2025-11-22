interface Entry {
    value :string
    expiry?: number
}

const store = new Map<string,Entry>();

function getEntry(key:string): string | null {
    const entry = store.get(key);
    if(!entry) return null;

    if(entry.expiry && Date.now() >entry.expiry){
        store.delete(key);
        return null;
    }

    return entry.value;
}

function setEntry(key: string, valueObj:Entry){
    store.set(key,valueObj)
}

export{
    getEntry,
    setEntry,
    type Entry
}