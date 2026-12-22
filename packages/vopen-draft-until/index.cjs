"use strict";
async function until(operation) {
  try {
    const data = await operation();
    return { data, error: null };
  } catch (error) {
    return { data: null, error };
  }
}
module.exports = { until };
