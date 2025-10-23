/**
 * Performs a simple fuzzy match check.
 * Returns true if all characters in the query appear in the target string in the same order,
 * but not necessarily consecutively. The match is case-insensitive.
 * @param query The search string.
 * @param target The string to search within.
 * @returns True if it's a fuzzy match, otherwise false.
 */
export const fuzzyMatch = (query: string, target: string): boolean => {
    if (!query) return true; // Empty query always matches
    if (!target) return false; // Nothing to match against

    const normalizedQuery = query.toLowerCase();
    const normalizedTarget = target.toLowerCase();

    let queryIndex = 0;
    let targetIndex = 0;

    while (queryIndex < normalizedQuery.length && targetIndex < normalizedTarget.length) {
        if (normalizedQuery[queryIndex] === normalizedTarget[targetIndex]) {
            queryIndex++;
        }
        targetIndex++;
    }

    return queryIndex === normalizedQuery.length;
};
