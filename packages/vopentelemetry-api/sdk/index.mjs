import api from './index.cjs';
export default api;
export const {
  context, trace, ROOT_CONTEXT, createContextKey, SpanKind, SpanStatusCode,
  TraceFlags, INVALID_TRACEID, INVALID_SPANID, INVALID_SPAN_CONTEXT,
  isValidTraceId, isValidSpanId, isSpanContextValid,
} = api;
