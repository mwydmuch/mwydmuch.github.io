'use strict';

function createGpuDrawTimer(gl) {
    if (!gl || !gl.getExtension) return null;

    const webgl2 = typeof gl.createQuery === "function";
    const ext = gl.getExtension(webgl2 ? "EXT_disjoint_timer_query_webgl2" : "EXT_disjoint_timer_query");
    if (!ext) return null;

    const target = ext.TIME_ELAPSED_EXT;
    const counterBits = webgl2 ? gl.getQuery(target, ext.QUERY_COUNTER_BITS_EXT) :
        ext.getQueryEXT(target, ext.QUERY_COUNTER_BITS_EXT);
    if (!counterBits) return null;

    const createQuery = webgl2 ? () => gl.createQuery() : () => ext.createQueryEXT();
    const beginQuery = webgl2 ? query => gl.beginQuery(target, query) : query => ext.beginQueryEXT(target, query);
    const endQuery = webgl2 ? () => gl.endQuery(target) : () => ext.endQueryEXT(target);
    const deleteQuery = webgl2 ? query => gl.deleteQuery(query) : query => ext.deleteQueryEXT(query);
    const isAvailable = webgl2 ? query => gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) :
        query => ext.getQueryObjectEXT(query, ext.QUERY_RESULT_AVAILABLE_EXT);
    const getResult = webgl2 ? query => gl.getQueryParameter(query, gl.QUERY_RESULT) :
        query => ext.getQueryObjectEXT(query, ext.QUERY_RESULT_EXT);

    // Clear any disjoint flag from before the first measurement.
    gl.getParameter(ext.GPU_DISJOINT_EXT);
    let pending = null;

    function clear() {
        if (pending === null) return;
        deleteQuery(pending);
        pending = null;
    }

    function measure(draw) {
        if (gl.isContextLost()) {
            draw();
            return null;
        }

        let milliseconds = null;
        if (pending !== null) {
            if (gl.getParameter(ext.GPU_DISJOINT_EXT)) clear();
            else if (isAvailable(pending)) {
                milliseconds = getResult(pending) / 1e6;
                clear();
            }
        }

        // Keep one query in flight and draw normally while its result is pending.
        const query = pending === null ? createQuery() : null;
        if (query !== null) beginQuery(query);
        try {
            draw();
        } finally {
            if (query !== null) {
                endQuery();
                pending = query;
            }
        }
        return milliseconds;
    }

    return {measure, clear};
}

module.exports = createGpuDrawTimer;
