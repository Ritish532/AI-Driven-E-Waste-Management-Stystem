/**
 * Firestore REST API helper.
 * Bypasses the Firestore SDK entirely to avoid COOP/offline issues.
 * Uses the Firebase Auth ID token for authentication.
 */

const PROJECT_ID = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'web-app-6f31c';
const BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

/**
 * Converts a Firestore REST API document to a plain JS object.
 */
function fromFirestoreDoc(doc) {
    if (!doc?.fields) return null;
    const result = {};
    for (const [key, val] of Object.entries(doc.fields)) {
        if ('integerValue' in val) result[key] = Number(val.integerValue);
        else if ('doubleValue' in val) result[key] = Number(val.doubleValue);
        else if ('stringValue' in val) result[key] = val.stringValue;
        else if ('booleanValue' in val) result[key] = val.booleanValue;
        else if ('nullValue' in val) result[key] = null;
        else if ('timestampValue' in val) result[key] = val.timestampValue;
        else if ('mapValue' in val) result[key] = fromFirestoreDoc(val.mapValue);
        else result[key] = val;
    }
    return result;
}

/**
 * Converts a plain JS object to Firestore REST API fields format.
 */
function toFirestoreFields(obj) {
    const fields = {};
    for (const [key, val] of Object.entries(obj)) {
        if (typeof val === 'number' && Number.isInteger(val)) {
            fields[key] = { integerValue: String(val) };
        } else if (typeof val === 'number') {
            fields[key] = { doubleValue: val };
        } else if (typeof val === 'string') {
            fields[key] = { stringValue: val };
        } else if (typeof val === 'boolean') {
            fields[key] = { booleanValue: val };
        } else if (val === null) {
            fields[key] = { nullValue: null };
        }
    }
    return fields;
}

/**
 * Get a Firestore document via REST API.
 * @param {string} collection 
 * @param {string} docId 
 * @param {string} idToken - Firebase Auth ID token
 */
export async function restGetDoc(collection, docId, idToken) {
    const url = `${BASE_URL}/${collection}/${docId}`;
    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${idToken}` }
    });
    if (res.status === 404) return null;
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || `Failed to get document (${res.status})`);
    }
    const doc = await res.json();
    return fromFirestoreDoc(doc);
}

/**
 * Patch (merge-update) a Firestore document via REST API.
 * Only the specified fields will be updated; other fields are left untouched.
 * @param {string} collection 
 * @param {string} docId 
 * @param {object} data - Plain JS object with fields to update
 * @param {string} idToken - Firebase Auth ID token
 */
export async function restPatchDoc(collection, docId, data, idToken) {
    const fields = toFirestoreFields(data);
    const fieldPaths = Object.keys(data).map(k => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join('&');
    const url = `${BASE_URL}/${collection}/${docId}?${fieldPaths}`;
    const res = await fetch(url, {
        method: 'PATCH',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fields }),
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || `Failed to update document (${res.status})`);
    }
    return await res.json();
}

/**
 * List all documents in a Firestore collection via REST API.
 * @param {string} collection 
 * @param {string} idToken - Firebase Auth ID token
 * @returns {Array} Array of plain JS objects with an added `_id` field
 */
export async function restListDocs(collection, idToken) {
    const url = `${BASE_URL}/${collection}`;
    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${idToken}` }
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || `Failed to list collection (${res.status})`);
    }
    const json = await res.json();
    if (!json.documents) return [];
    return json.documents.map(doc => ({
        _id: doc.name.split('/').pop(),
        ...fromFirestoreDoc(doc),
    }));
}

/**
 * Create a new Firestore document via REST API (POST).
 * @param {string} collection 
 * @param {object} data - Plain JS object with document data
 * @param {string} idToken - Firebase Auth ID token
 */
export async function restPostDoc(collection, data, idToken) {
    const fields = toFirestoreFields(data);
    const url = `${BASE_URL}/${collection}`;
    const res = await fetch(url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${idToken}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fields }),
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err?.error?.message || `Failed to create document (${res.status})`);
    }
    const doc = await res.json();
    return {
        _id: doc.name.split('/').pop(),
        ...fromFirestoreDoc(doc),
    };
}

// End of Firestore REST helpers
