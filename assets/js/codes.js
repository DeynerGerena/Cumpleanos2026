/* codes.js — validación de contraseña y códigos secretos.
   Los códigos NO se guardan en texto plano: config/destinations.js solo contiene su hash SHA-256.
   Normalización: sin acentos, sin espacios/guiones, en mayúsculas (así "Picnic", "pic-nic" y "PICNIC" valen igual). */
(function (global) {
  "use strict";

  function normalize(value) {
    return String(value || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/[\s\-_.]+/g, "");
  }

  /* SHA-256 en JS puro, solo se usa si crypto.subtle no está disponible (p. ej. HTTP sin cifrar). */
  function sha256Fallback(ascii) {
    function rightRotate(v, a) { return (v >>> a) | (v << (32 - a)); }
    var maxWord = Math.pow(2, 32), i, j, result = "";
    var words = [], asciiBitLength = ascii.length * 8;
    var hash = [], k = [], isComposite = {}, primeCounter = 0;
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += "\x80";
    while (ascii.length % 64 - 56) ascii += "\x00";
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
            w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? 0 : "") + b.toString(16);
      }
    }
    return result;
  }

  function toBinaryString(text) {
    var bytes = new TextEncoder().encode(text), s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return s;
  }

  async function sha256(text) {
    var subtle = global.crypto && global.crypto.subtle;
    if (subtle) {
      var buf = await subtle.digest("SHA-256", new TextEncoder().encode(text));
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return b.toString(16).padStart(2, "0");
      }).join("");
    }
    return sha256Fallback(toBinaryString(text));
  }

  function salt() {
    return (global.CONFIG && global.CONFIG.salt) || "";
  }

  async function hash(code) {
    return sha256(salt() + ":" + normalize(code));
  }

  async function verify(input, expectedHash) {
    if (!input || !expectedHash) return false;
    return (await hash(input)) === String(expectedHash).toLowerCase();
  }

  global.Codes = { normalize: normalize, hash: hash, verify: verify };
  if (typeof module !== "undefined" && module.exports) module.exports = { normalize: normalize, sha256Fallback: sha256Fallback, toBinaryString: toBinaryString };
})(typeof window !== "undefined" ? window : globalThis);
