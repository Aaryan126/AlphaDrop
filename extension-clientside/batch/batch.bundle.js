(() => {
  // node_modules/fflate/esm/browser.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start) {
    var b = new u16(31);
    for (var i = 0; i < 31; ++i) {
      b[i] = start += 1 << eb[i - 1];
    }
    var r = new i32(b[30]);
    for (var i = 1; i < 30; ++i) {
      for (var j = b[i]; j < b[i + 1]; ++j) {
        r[j] = j - b[i] << 5 | i;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var hMap = function(cd, mb, r) {
    var s = cd.length;
    var i = 0;
    var l = new u16(mb);
    for (; i < s; ++i) {
      if (cd[i])
        ++l[cd[i] - 1];
    }
    var le = new u16(mb);
    for (i = 1; i < mb; ++i) {
      le[i] = le[i - 1] + l[i - 1] << 1;
    }
    var co;
    if (r) {
      co = new u16(1 << mb);
      var rvb = 15 - mb;
      for (i = 0; i < s; ++i) {
        if (cd[i]) {
          var sv = i << 4 | cd[i];
          var r_1 = mb - cd[i];
          var v = le[cd[i] - 1]++ << r_1;
          for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
            co[rev[v] >> rvb] = sv;
          }
        }
      }
    } else {
      co = new u16(s);
      for (i = 0; i < s; ++i) {
        if (cd[i]) {
          co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
        }
      }
    }
    return co;
  };
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var flm = /* @__PURE__ */ hMap(flt, 9, 0);
  var fdm = /* @__PURE__ */ hMap(fdt, 5, 0);
  var shft = function(p) {
    return (p + 7) / 8 | 0;
  };
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    // determined by compression function
    "no callback",
    "invalid UTF-8 data",
    "extra field too long",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data"
    // determined by unknown compression method
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var wbits = function(d, p, v) {
    v <<= p & 7;
    var o = p / 8 | 0;
    d[o] |= v;
    d[o + 1] |= v >> 8;
  };
  var wbits16 = function(d, p, v) {
    v <<= p & 7;
    var o = p / 8 | 0;
    d[o] |= v;
    d[o + 1] |= v >> 8;
    d[o + 2] |= v >> 16;
  };
  var hTree = function(d, mb) {
    var t = [];
    for (var i = 0; i < d.length; ++i) {
      if (d[i])
        t.push({ s: i, f: d[i] });
    }
    var s = t.length;
    var t2 = t.slice();
    if (!s)
      return { t: et, l: 0 };
    if (s == 1) {
      var v = new u8(t[0].s + 1);
      v[t[0].s] = 1;
      return { t: v, l: 1 };
    }
    t.sort(function(a, b) {
      return a.f - b.f;
    });
    t.push({ s: -1, f: 25001 });
    var l = t[0], r = t[1], i0 = 0, i1 = 1, i2 = 2;
    t[0] = { s: -1, f: l.f + r.f, l, r };
    while (i1 != s - 1) {
      l = t[t[i0].f < t[i2].f ? i0++ : i2++];
      r = t[i0 != i1 && t[i0].f < t[i2].f ? i0++ : i2++];
      t[i1++] = { s: -1, f: l.f + r.f, l, r };
    }
    var maxSym = t2[0].s;
    for (var i = 1; i < s; ++i) {
      if (t2[i].s > maxSym)
        maxSym = t2[i].s;
    }
    var tr = new u16(maxSym + 1);
    var mbt = ln(t[i1 - 1], tr, 0);
    if (mbt > mb) {
      var i = 0, dt = 0;
      var lft = mbt - mb, cst = 1 << lft;
      t2.sort(function(a, b) {
        return tr[b.s] - tr[a.s] || a.f - b.f;
      });
      for (; i < s; ++i) {
        var i2_1 = t2[i].s;
        if (tr[i2_1] > mb) {
          dt += cst - (1 << mbt - tr[i2_1]);
          tr[i2_1] = mb;
        } else
          break;
      }
      dt >>= lft;
      while (dt > 0) {
        var i2_2 = t2[i].s;
        if (tr[i2_2] < mb)
          dt -= 1 << mb - tr[i2_2]++ - 1;
        else
          ++i;
      }
      for (; i >= 0 && dt; --i) {
        var i2_3 = t2[i].s;
        if (tr[i2_3] == mb) {
          --tr[i2_3];
          ++dt;
        }
      }
      mbt = mb;
    }
    return { t: new u8(tr), l: mbt };
  };
  var ln = function(n, l, d) {
    return n.s == -1 ? Math.max(ln(n.l, l, d + 1), ln(n.r, l, d + 1)) : l[n.s] = d;
  };
  var lc = function(c) {
    var s = c.length;
    while (s && !c[--s])
      ;
    var cl = new u16(++s);
    var cli = 0, cln = c[0], cls = 1;
    var w = function(v) {
      cl[cli++] = v;
    };
    for (var i = 1; i <= s; ++i) {
      if (c[i] == cln && i != s)
        ++cls;
      else {
        if (!cln && cls > 2) {
          for (; cls > 138; cls -= 138)
            w(32754);
          if (cls > 2) {
            w(cls > 10 ? cls - 11 << 5 | 28690 : cls - 3 << 5 | 12305);
            cls = 0;
          }
        } else if (cls > 3) {
          w(cln), --cls;
          for (; cls > 6; cls -= 6)
            w(8304);
          if (cls > 2)
            w(cls - 3 << 5 | 8208), cls = 0;
        }
        while (cls--)
          w(cln);
        cls = 1;
        cln = c[i];
      }
    }
    return { c: cl.subarray(0, cli), n: s };
  };
  var clen = function(cf, cl) {
    var l = 0;
    for (var i = 0; i < cl.length; ++i)
      l += cf[i] * cl[i];
    return l;
  };
  var wfblk = function(out, pos, dat) {
    var s = dat.length;
    var o = shft(pos + 2);
    out[o] = s & 255;
    out[o + 1] = s >> 8;
    out[o + 2] = out[o] ^ 255;
    out[o + 3] = out[o + 1] ^ 255;
    for (var i = 0; i < s; ++i)
      out[o + i + 4] = dat[i];
    return (o + 4 + s) * 8;
  };
  var wblk = function(dat, out, final, syms, lf, df, eb, li, bs, bl, p) {
    wbits(out, p++, final);
    ++lf[256];
    var _a2 = hTree(lf, 15), dlt = _a2.t, mlb = _a2.l;
    var _b2 = hTree(df, 15), ddt = _b2.t, mdb = _b2.l;
    var _c = lc(dlt), lclt = _c.c, nlc = _c.n;
    var _d = lc(ddt), lcdt = _d.c, ndc = _d.n;
    var lcfreq = new u16(19);
    for (var i = 0; i < lclt.length; ++i)
      ++lcfreq[lclt[i] & 31];
    for (var i = 0; i < lcdt.length; ++i)
      ++lcfreq[lcdt[i] & 31];
    var _e = hTree(lcfreq, 7), lct = _e.t, mlcb = _e.l;
    var nlcc = 19;
    for (; nlcc > 4 && !lct[clim[nlcc - 1]]; --nlcc)
      ;
    var flen = bl + 5 << 3;
    var ftlen = clen(lf, flt) + clen(df, fdt) + eb;
    var dtlen = clen(lf, dlt) + clen(df, ddt) + eb + 14 + 3 * nlcc + clen(lcfreq, lct) + 2 * lcfreq[16] + 3 * lcfreq[17] + 7 * lcfreq[18];
    if (bs >= 0 && flen <= ftlen && flen <= dtlen)
      return wfblk(out, p, dat.subarray(bs, bs + bl));
    var lm, ll, dm, dl;
    wbits(out, p, 1 + (dtlen < ftlen)), p += 2;
    if (dtlen < ftlen) {
      lm = hMap(dlt, mlb, 0), ll = dlt, dm = hMap(ddt, mdb, 0), dl = ddt;
      var llm = hMap(lct, mlcb, 0);
      wbits(out, p, nlc - 257);
      wbits(out, p + 5, ndc - 1);
      wbits(out, p + 10, nlcc - 4);
      p += 14;
      for (var i = 0; i < nlcc; ++i)
        wbits(out, p + 3 * i, lct[clim[i]]);
      p += 3 * nlcc;
      var lcts = [lclt, lcdt];
      for (var it = 0; it < 2; ++it) {
        var clct = lcts[it];
        for (var i = 0; i < clct.length; ++i) {
          var len = clct[i] & 31;
          wbits(out, p, llm[len]), p += lct[len];
          if (len > 15)
            wbits(out, p, clct[i] >> 5 & 127), p += clct[i] >> 12;
        }
      }
    } else {
      lm = flm, ll = flt, dm = fdm, dl = fdt;
    }
    for (var i = 0; i < li; ++i) {
      var sym = syms[i];
      if (sym > 255) {
        var len = sym >> 18 & 31;
        wbits16(out, p, lm[len + 257]), p += ll[len + 257];
        if (len > 7)
          wbits(out, p, sym >> 23 & 31), p += fleb[len];
        var dst = sym & 31;
        wbits16(out, p, dm[dst]), p += dl[dst];
        if (dst > 3)
          wbits16(out, p, sym >> 5 & 8191), p += fdeb[dst];
      } else {
        wbits16(out, p, lm[sym]), p += ll[sym];
      }
    }
    wbits16(out, p, lm[256]);
    return p + ll[256];
  };
  var deo = /* @__PURE__ */ new i32([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
  var et = /* @__PURE__ */ new u8(0);
  var dflt = function(dat, lvl, plvl, pre, post, st) {
    var s = st.z || dat.length;
    var o = new u8(pre + s + 5 * (1 + Math.ceil(s / 7e3)) + post);
    var w = o.subarray(pre, o.length - post);
    var lst = st.l;
    var pos = (st.r || 0) & 7;
    if (lvl) {
      if (pos)
        w[0] = st.r >> 3;
      var opt = deo[lvl - 1];
      var n = opt >> 13, c = opt & 8191;
      var msk_1 = (1 << plvl) - 1;
      var prev = st.p || new u16(32768), head = st.h || new u16(msk_1 + 1);
      var bs1_1 = Math.ceil(plvl / 3), bs2_1 = 2 * bs1_1;
      var hsh = function(i2) {
        return (dat[i2] ^ dat[i2 + 1] << bs1_1 ^ dat[i2 + 2] << bs2_1) & msk_1;
      };
      var syms = new i32(25e3);
      var lf = new u16(288), df = new u16(32);
      var lc_1 = 0, eb = 0, i = st.i || 0, li = 0, wi = st.w || 0, bs = 0;
      for (; i + 2 < s; ++i) {
        var hv = hsh(i);
        var imod = i & 32767, pimod = head[hv];
        prev[imod] = pimod;
        head[hv] = imod;
        if (wi <= i) {
          var rem = s - i;
          if ((lc_1 > 7e3 || li > 24576) && (rem > 423 || !lst)) {
            pos = wblk(dat, w, 0, syms, lf, df, eb, li, bs, i - bs, pos);
            li = lc_1 = eb = 0, bs = i;
            for (var j = 0; j < 286; ++j)
              lf[j] = 0;
            for (var j = 0; j < 30; ++j)
              df[j] = 0;
          }
          var l = 2, d = 0, ch_1 = c, dif = imod - pimod & 32767;
          if (rem > 2 && hv == hsh(i - dif)) {
            var maxn = Math.min(n, rem) - 1;
            var maxd = Math.min(32767, i);
            var ml = Math.min(258, rem);
            while (dif <= maxd && --ch_1 && imod != pimod) {
              if (dat[i + l] == dat[i + l - dif]) {
                var nl = 0;
                for (; nl < ml && dat[i + nl] == dat[i + nl - dif]; ++nl)
                  ;
                if (nl > l) {
                  l = nl, d = dif;
                  if (nl > maxn)
                    break;
                  var mmd = Math.min(dif, nl - 2);
                  var md = 0;
                  for (var j = 0; j < mmd; ++j) {
                    var ti = i - dif + j & 32767;
                    var pti = prev[ti];
                    var cd = ti - pti & 32767;
                    if (cd > md)
                      md = cd, pimod = ti;
                  }
                }
              }
              imod = pimod, pimod = prev[imod];
              dif += imod - pimod & 32767;
            }
          }
          if (d) {
            syms[li++] = 268435456 | revfl[l] << 18 | revfd[d];
            var lin = revfl[l] & 31, din = revfd[d] & 31;
            eb += fleb[lin] + fdeb[din];
            ++lf[257 + lin];
            ++df[din];
            wi = i + l;
            ++lc_1;
          } else {
            syms[li++] = dat[i];
            ++lf[dat[i]];
          }
        }
      }
      for (i = Math.max(i, wi); i < s; ++i) {
        syms[li++] = dat[i];
        ++lf[dat[i]];
      }
      pos = wblk(dat, w, lst, syms, lf, df, eb, li, bs, i - bs, pos);
      if (!lst) {
        st.r = pos & 7 | w[pos / 8 | 0] << 3;
        pos -= 7;
        st.h = head, st.p = prev, st.i = i, st.w = wi;
      }
    } else {
      for (var i = st.w || 0; i < s + lst; i += 65535) {
        var e = i + 65535;
        if (e >= s) {
          w[pos / 8 | 0] = lst;
          e = s;
        }
        pos = wfblk(w, pos + 1, dat.subarray(i, e));
      }
      st.i = s;
    }
    return slc(o, 0, pre + shft(pos) + post);
  };
  var crct = /* @__PURE__ */ function() {
    var t = new Int32Array(256);
    for (var i = 0; i < 256; ++i) {
      var c = i, k = 9;
      while (--k)
        c = (c & 1 && -306674912) ^ c >>> 1;
      t[i] = c;
    }
    return t;
  }();
  var crc = function() {
    var c = -1;
    return {
      p: function(d) {
        var cr = c;
        for (var i = 0; i < d.length; ++i)
          cr = crct[cr & 255 ^ d[i]] ^ cr >>> 8;
        c = cr;
      },
      d: function() {
        return ~c;
      }
    };
  };
  var dopt = function(dat, opt, pre, post, st) {
    if (!st) {
      st = { l: 1 };
      if (opt.dictionary) {
        var dict = opt.dictionary.subarray(-32768);
        var newDat = new u8(dict.length + dat.length);
        newDat.set(dict);
        newDat.set(dat, dict.length);
        dat = newDat;
        st.w = dict.length;
      }
    }
    return dflt(dat, opt.level == null ? 6 : opt.level, opt.mem == null ? st.l ? Math.ceil(Math.max(8, Math.min(13, Math.log(dat.length))) * 1.5) : 20 : 12 + opt.mem, pre, post, st);
  };
  var mrg = function(a, b) {
    var o = {};
    for (var k in a)
      o[k] = a[k];
    for (var k in b)
      o[k] = b[k];
    return o;
  };
  var wbytes = function(d, b, v) {
    for (; v; ++b)
      d[b] = v, v >>>= 8;
  };
  var Deflate = /* @__PURE__ */ function() {
    function Deflate2(opts, cb) {
      if (typeof opts == "function")
        cb = opts, opts = {};
      this.ondata = cb;
      this.o = opts || {};
      this.s = { l: 0, i: 32768, w: 32768, z: 32768 };
      this.b = new u8(98304);
      if (this.o.dictionary) {
        var dict = this.o.dictionary.subarray(-32768);
        this.b.set(dict, 32768 - dict.length);
        this.s.i = 32768 - dict.length;
      }
    }
    Deflate2.prototype.p = function(c, f) {
      this.ondata(dopt(c, this.o, 0, 0, this.s), f);
    };
    Deflate2.prototype.push = function(chunk, final) {
      if (!this.ondata)
        err(5);
      if (this.s.l)
        err(4);
      var endLen = chunk.length + this.s.z;
      if (endLen > this.b.length) {
        if (endLen > 2 * this.b.length - 32768) {
          var newBuf = new u8(endLen & -32768);
          newBuf.set(this.b.subarray(0, this.s.z));
          this.b = newBuf;
        }
        var split = this.b.length - this.s.z;
        this.b.set(chunk.subarray(0, split), this.s.z);
        this.s.z = this.b.length;
        this.p(this.b, false);
        this.b.set(this.b.subarray(-32768));
        this.b.set(chunk.subarray(split), 32768);
        this.s.z = chunk.length - split + 32768;
        this.s.i = 32766, this.s.w = 32768;
      } else {
        this.b.set(chunk, this.s.z);
        this.s.z += chunk.length;
      }
      this.s.l = final & 1;
      if (this.s.z > this.s.w + 8191 || final) {
        this.p(this.b, final || false);
        this.s.w = this.s.i, this.s.i -= 2;
      }
      if (final) {
        this.s = this.o = {};
        this.b = et;
      }
    };
    Deflate2.prototype.flush = function(sync) {
      if (!this.ondata)
        err(5);
      if (this.s.l)
        err(4);
      this.p(this.b, false);
      this.s.w = this.s.i, this.s.i -= 2;
      if (sync) {
        var c = new u8(6);
        c[0] = this.s.r >> 3;
        var ep = wfblk(c, this.s.r, et);
        this.s.r = 0;
        this.ondata(c.subarray(0, ep >> 3), false);
      }
    };
    return Deflate2;
  }();
  var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }
  function strToU8(str, latin1) {
    if (latin1) {
      var ar_1 = new u8(str.length);
      for (var i = 0; i < str.length; ++i)
        ar_1[i] = str.charCodeAt(i);
      return ar_1;
    }
    if (te)
      return te.encode(str);
    var l = str.length;
    var ar = new u8(str.length + (str.length >> 1));
    var ai = 0;
    var w = function(v) {
      ar[ai++] = v;
    };
    for (var i = 0; i < l; ++i) {
      if (ai + 5 > ar.length) {
        var n = new u8(ai + 8 + (l - i << 1));
        n.set(ar);
        ar = n;
      }
      var c = str.charCodeAt(i);
      if (c < 128 || latin1)
        w(c);
      else if (c < 2048)
        w(192 | c >> 6), w(128 | c & 63);
      else if (c > 55295 && c < 57344)
        c = 65536 + (c & 1023 << 10) | str.charCodeAt(++i) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
      else
        w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
    }
    return slc(ar, 0, ai);
  }
  var dbf = function(l) {
    return l == 1 ? 3 : l < 6 ? 2 : l == 9 ? 1 : 0;
  };
  var exfl = function(ex) {
    var le = 0;
    if (ex) {
      for (var k in ex) {
        var l = ex[k].length;
        if (l > 65535)
          err(9);
        le += l + 4;
      }
    }
    return le;
  };
  var wzh = function(d, b, f, fn, u, c, ce, co) {
    var fl2 = fn.length, ex = f.extra, col = co && co.length;
    var exl = exfl(ex);
    wbytes(d, b, ce != null ? 33639248 : 67324752), b += 4;
    if (ce != null)
      d[b++] = 20, d[b++] = f.os;
    d[b] = 20, b += 2;
    d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
    d[b++] = f.compression & 255, d[b++] = f.compression >> 8;
    var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
    if (y < 0 || y > 119)
      err(10);
    wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
    if (c != -1) {
      wbytes(d, b, f.crc);
      wbytes(d, b + 4, c < 0 ? -c - 2 : c);
      wbytes(d, b + 8, f.size);
    }
    wbytes(d, b + 12, fl2);
    wbytes(d, b + 14, exl), b += 16;
    if (ce != null) {
      wbytes(d, b, col);
      wbytes(d, b + 6, f.attrs);
      wbytes(d, b + 10, ce), b += 14;
    }
    d.set(fn, b);
    b += fl2;
    if (exl) {
      for (var k in ex) {
        var exf = ex[k], l = exf.length;
        wbytes(d, b, +k);
        wbytes(d, b + 2, l);
        d.set(exf, b + 4), b += 4 + l;
      }
    }
    if (col)
      d.set(co, b), b += col;
    return b;
  };
  var wzf = function(o, b, c, d, e) {
    wbytes(o, b, 101010256);
    wbytes(o, b + 8, c);
    wbytes(o, b + 10, c);
    wbytes(o, b + 12, d);
    wbytes(o, b + 16, e);
  };
  var ZipPassThrough = /* @__PURE__ */ function() {
    function ZipPassThrough2(filename) {
      this.filename = filename;
      this.c = crc();
      this.size = 0;
      this.compression = 0;
    }
    ZipPassThrough2.prototype.process = function(chunk, final) {
      this.ondata(null, chunk, final);
    };
    ZipPassThrough2.prototype.push = function(chunk, final) {
      if (!this.ondata)
        err(5);
      this.c.p(chunk);
      this.size += chunk.length;
      if (final)
        this.crc = this.c.d();
      this.process(chunk, final || false);
    };
    return ZipPassThrough2;
  }();
  var ZipDeflate = /* @__PURE__ */ function() {
    function ZipDeflate2(filename, opts) {
      var _this = this;
      if (!opts)
        opts = {};
      ZipPassThrough.call(this, filename);
      this.d = new Deflate(opts, function(dat, final) {
        _this.ondata(null, dat, final);
      });
      this.compression = 8;
      this.flag = dbf(opts.level);
    }
    ZipDeflate2.prototype.process = function(chunk, final) {
      try {
        this.d.push(chunk, final);
      } catch (e) {
        this.ondata(e, null, final);
      }
    };
    ZipDeflate2.prototype.push = function(chunk, final) {
      ZipPassThrough.prototype.push.call(this, chunk, final);
    };
    return ZipDeflate2;
  }();
  var Zip = /* @__PURE__ */ function() {
    function Zip2(cb) {
      this.ondata = cb;
      this.u = [];
      this.d = 1;
    }
    Zip2.prototype.add = function(file) {
      var _this = this;
      if (!this.ondata)
        err(5);
      if (this.d & 2)
        this.ondata(err(4 + (this.d & 1) * 8, 0, 1), null, false);
      else {
        var f = strToU8(file.filename), fl_1 = f.length;
        var com = file.comment, o = com && strToU8(com);
        var u = fl_1 != file.filename.length || o && com.length != o.length;
        var hl_1 = fl_1 + exfl(file.extra) + 30;
        if (fl_1 > 65535)
          this.ondata(err(11, 0, 1), null, false);
        var header = new u8(hl_1);
        wzh(header, 0, file, f, u, -1);
        var chks_1 = [header];
        var pAll_1 = function() {
          for (var _i = 0, chks_2 = chks_1; _i < chks_2.length; _i++) {
            var chk = chks_2[_i];
            _this.ondata(null, chk, false);
          }
          chks_1 = [];
        };
        var tr_1 = this.d;
        this.d = 0;
        var ind_1 = this.u.length;
        var uf_1 = mrg(file, {
          f,
          u,
          o,
          t: function() {
            if (file.terminate)
              file.terminate();
          },
          r: function() {
            pAll_1();
            if (tr_1) {
              var nxt = _this.u[ind_1 + 1];
              if (nxt)
                nxt.r();
              else
                _this.d = 1;
            }
            tr_1 = 1;
          }
        });
        var cl_1 = 0;
        file.ondata = function(err2, dat, final) {
          if (err2) {
            _this.ondata(err2, dat, final);
            _this.terminate();
          } else {
            cl_1 += dat.length;
            chks_1.push(dat);
            if (final) {
              var dd = new u8(16);
              wbytes(dd, 0, 134695760);
              wbytes(dd, 4, file.crc);
              wbytes(dd, 8, cl_1);
              wbytes(dd, 12, file.size);
              chks_1.push(dd);
              uf_1.c = cl_1, uf_1.b = hl_1 + cl_1 + 16, uf_1.crc = file.crc, uf_1.size = file.size;
              if (tr_1)
                uf_1.r();
              tr_1 = 1;
            } else if (tr_1)
              pAll_1();
          }
        };
        this.u.push(uf_1);
      }
    };
    Zip2.prototype.end = function() {
      var _this = this;
      if (this.d & 2) {
        this.ondata(err(4 + (this.d & 1) * 8, 0, 1), null, true);
        return;
      }
      if (this.d)
        this.e();
      else
        this.u.push({
          r: function() {
            if (!(_this.d & 1))
              return;
            _this.u.splice(-1, 1);
            _this.e();
          },
          t: function() {
          }
        });
      this.d = 3;
    };
    Zip2.prototype.e = function() {
      var bt = 0, l = 0, tl = 0;
      for (var _i = 0, _a2 = this.u; _i < _a2.length; _i++) {
        var f = _a2[_i];
        tl += 46 + f.f.length + exfl(f.extra) + (f.o ? f.o.length : 0);
      }
      var out = new u8(tl + 22);
      for (var _b2 = 0, _c = this.u; _b2 < _c.length; _b2++) {
        var f = _c[_b2];
        wzh(out, bt, f, f.f, f.u, -f.c - 2, l, f.o);
        bt += 46 + f.f.length + exfl(f.extra) + (f.o ? f.o.length : 0), l += f.b;
      }
      wzf(out, bt, this.u.length, tl, l);
      this.ondata(null, out, true);
      this.d = 2;
    };
    Zip2.prototype.terminate = function() {
      for (var _i = 0, _a2 = this.u; _i < _a2.length; _i++) {
        var f = _a2[_i];
        f.t();
      }
      this.d = 2;
    };
    return Zip2;
  }();

  // lib/batch-idb.js
  var DB_NAME = "alphadrop-batch";
  var DB_VERSION = 1;
  var INPUT_STORE = "inputs";
  var RESULT_STORE = "results";
  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(INPUT_STORE)) {
          db.createObjectStore(INPUT_STORE, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(RESULT_STORE)) {
          db.createObjectStore(RESULT_STORE, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function withStore(storeName, mode, operation) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const request = operation(tx.objectStore(storeName));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      tx.oncomplete = () => db.close();
    });
  }
  function putInput(record) {
    return withStore(INPUT_STORE, "readwrite", (store) => store.put(record));
  }
  function getAllResults() {
    return withStore(RESULT_STORE, "readonly", (store) => store.getAll());
  }
  function getResult(id) {
    return withStore(RESULT_STORE, "readonly", (store) => store.get(id));
  }
  function deleteItem(id) {
    return (async () => {
      await withStore(INPUT_STORE, "readwrite", (store) => store.delete(id));
      await withStore(RESULT_STORE, "readwrite", (store) => store.delete(id));
    })();
  }
  function deleteResult(id) {
    return withStore(RESULT_STORE, "readwrite", (store) => store.delete(id));
  }
  function clearAllBatchData() {
    return (async () => {
      await withStore(INPUT_STORE, "readwrite", (store) => store.clear());
      await withStore(RESULT_STORE, "readwrite", (store) => store.clear());
    })();
  }

  // batch/batch.js
  var BATCH_STATE_KEY = "batchState";
  var MAX_BATCH_SIZE = 25;
  var ZIP_FILENAME = "alphadrop-no-bg.zip";
  var el = {
    // Setup view
    setupView: document.getElementById("setup-view"),
    maxCount: document.getElementById("max-count"),
    dropZone: document.getElementById("drop-zone"),
    selectBtn: document.getElementById("select-btn"),
    fileInput: document.getElementById("file-input"),
    stagedSection: document.getElementById("staged-section"),
    stagedCount: document.getElementById("staged-count"),
    stagedGrid: document.getElementById("staged-grid"),
    clearStaged: document.getElementById("clear-staged"),
    setupControls: document.getElementById("setup-controls"),
    startBtn: document.getElementById("start-btn"),
    methodPills: document.querySelectorAll(".method-pill"),
    // Run view
    runView: document.getElementById("run-view"),
    headerActions: document.getElementById("header-actions"),
    resumeBanner: document.getElementById("resume-banner"),
    resumeDetail: document.getElementById("resume-detail"),
    resumeBtn: document.getElementById("resume-btn"),
    doneCount: document.getElementById("done-count"),
    totalCount: document.getElementById("total-count"),
    cancelBtn: document.getElementById("cancel-btn"),
    progressFill: document.getElementById("progress-fill"),
    currentLabel: document.getElementById("current-label"),
    queueList: document.getElementById("queue-list"),
    downloadAllBtn: document.getElementById("download-all-btn"),
    downloadAllLabel: document.getElementById("download-all-label"),
    newBatchBtn: document.getElementById("new-batch-btn"),
    // Shared
    errorBanner: document.getElementById("error-banner"),
    // Lightbox (enlarge view)
    lightbox: document.getElementById("lightbox"),
    lightboxContent: document.getElementById("lightbox-content"),
    lightboxImage: document.getElementById("lightbox-image"),
    lightboxLabel: document.getElementById("lightbox-label"),
    lightboxClose: document.getElementById("lightbox-close"),
    // Crop modal
    cropModal: document.getElementById("crop-modal"),
    cropImage: document.getElementById("crop-image"),
    cropImageContainer: document.getElementById("crop-image-container"),
    cropSelection: document.getElementById("crop-selection"),
    cropCancel: document.getElementById("crop-cancel"),
    cropReset: document.getElementById("crop-reset"),
    cropApply: document.getElementById("crop-apply")
  };
  var staged = [];
  var method = "matting";
  var batchState = null;
  var offscreenActive = false;
  function sendRuntime(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (res) => {
          void chrome.runtime.lastError;
          resolve(res);
        });
      } catch {
        resolve(void 0);
      }
    });
  }
  async function ensureOffscreen() {
    await sendRuntime({ type: "ENSURE_OFFSCREEN" });
  }
  function showSetup() {
    el.runView.classList.add("hidden");
    el.headerActions.classList.add("hidden");
    el.setupView.classList.remove("hidden");
    renderSetup();
  }
  function showRun() {
    el.setupView.classList.add("hidden");
    el.headerActions.classList.remove("hidden");
    el.runView.classList.remove("hidden");
    renderRun();
  }
  async function makeThumb(blob) {
    const bitmap = await createImageBitmap(blob);
    const size = 320;
    const scale = Math.min(size / bitmap.width, size / bitmap.height, 1);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.85);
  }
  async function addFiles(fileList) {
    const files = Array.from(fileList);
    let skipped = 0;
    let overLimit = 0;
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        skipped++;
        continue;
      }
      if (staged.length >= MAX_BATCH_SIZE) {
        overLimit++;
        continue;
      }
      const id = `item_${Date.now()}_${staged.length}_${Math.random().toString(36).slice(2, 8)}`;
      try {
        const thumb = await makeThumb(file);
        await putInput({ id, name: file.name, blob: file });
        staged.push({
          id,
          name: file.name,
          thumb,
          fullUrl: URL.createObjectURL(file)
          // full-res for lightbox/crop
        });
      } catch (e) {
        console.error(`AlphaDrop: could not stage "${file.name}":`, e);
        skipped++;
      }
    }
    renderSetup();
    if (overLimit > 0) {
      showError(`Batch limit is ${MAX_BATCH_SIZE} images \u2014 ${overLimit} file(s) not added.`);
    } else if (skipped > 0) {
      showError(`${skipped} file(s) skipped \u2014 images only.`);
    }
  }
  async function removeStaged(id) {
    await deleteItem(id);
    const item = staged.find((i) => i.id === id);
    if (item?.fullUrl)
      URL.revokeObjectURL(item.fullUrl);
    staged = staged.filter((i) => i.id !== id);
    renderSetup();
  }
  function renderSetup() {
    const hasImages = staged.length > 0;
    el.stagedSection.classList.toggle("hidden", !hasImages);
    el.setupControls.classList.toggle("hidden", !hasImages);
    el.stagedCount.textContent = staged.length;
    el.startBtn.disabled = !hasImages;
    el.startBtn.textContent = hasImages ? `Remove Backgrounds (${staged.length})` : "Remove Backgrounds";
    el.stagedGrid.replaceChildren(
      ...staged.map((item) => {
        const cell = document.createElement("div");
        cell.className = "staged-item";
        cell.title = item.name;
        const img = document.createElement("img");
        img.src = item.thumb;
        img.alt = item.name;
        const buttons = document.createElement("div");
        buttons.className = "frame-buttons";
        const cropBtn = document.createElement("button");
        cropBtn.className = "frame-btn";
        cropBtn.title = "Crop";
        cropBtn.setAttribute("aria-label", `Crop ${item.name}`);
        cropBtn.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>';
        cropBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openCropModal(item.id);
        });
        const expandBtn = document.createElement("button");
        expandBtn.className = "frame-btn";
        expandBtn.title = "Enlarge";
        expandBtn.setAttribute("aria-label", `Enlarge ${item.name}`);
        expandBtn.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
        expandBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openLightbox(item);
        });
        buttons.append(cropBtn, expandBtn);
        const remove = document.createElement("button");
        remove.className = "remove-btn";
        remove.textContent = "\xD7";
        remove.title = "Remove";
        remove.setAttribute("aria-label", `Remove ${item.name}`);
        remove.addEventListener("click", (e) => {
          e.stopPropagation();
          removeStaged(item.id);
        });
        cell.addEventListener("click", () => openLightbox(item));
        cell.append(img, buttons, remove);
        return cell;
      })
    );
  }
  async function startBatch() {
    if (staged.length === 0)
      return;
    el.startBtn.disabled = true;
    await ensureOffscreen();
    const res = await sendRuntime({ type: "BATCH_START", items: staged, method });
    if (!res?.success) {
      el.startBtn.disabled = false;
      showError(res?.error || "Failed to start batch processing.");
      return;
    }
    showRun();
  }
  async function resumeBatch() {
    el.resumeBtn.disabled = true;
    await ensureOffscreen();
    const res = await sendRuntime({ type: "BATCH_RETRY", method: batchState?.method });
    el.resumeBtn.disabled = false;
    if (!res?.success) {
      showError(res?.error || "Failed to resume batch.");
    }
  }
  async function cancelBatch() {
    await sendRuntime({ type: "BATCH_CANCEL" });
    el.cancelBtn.classList.add("hidden");
    el.currentLabel.textContent = "Cancelling \u2014 finishing current image\u2026";
  }
  function needsResume() {
    if (!batchState || offscreenActive)
      return false;
    return batchState.items.some((i) => i.status === "pending" || i.status === "processing");
  }
  function renderRun() {
    if (!batchState)
      return;
    const items = batchState.items;
    const total = items.length;
    const done = items.filter((i) => i.status === "done").length;
    const failed = items.filter((i) => i.status === "error").length;
    const running = Boolean(batchState.processing) && offscreenActive;
    el.doneCount.textContent = done;
    el.totalCount.textContent = total;
    const current = batchState.current;
    const currentPct = current ? (current.pct || 0) / 100 : 0;
    const overall = total > 0 ? (done + currentPct) / total * 100 : 0;
    el.progressFill.style.width = `${Math.min(100, overall)}%`;
    if (running && current) {
      el.currentLabel.textContent = `Processing \u201C${current.name}\u201D \u2014 ${current.label || ""} ${Math.round(current.pct || 0)}%`;
    } else if (!batchState.processing) {
      el.currentLabel.textContent = failed > 0 ? `Finished with ${failed} failure(s).` : "All done.";
    } else {
      el.currentLabel.textContent = "";
    }
    el.resumeBanner.classList.toggle("hidden", !needsResume());
    if (needsResume()) {
      const remaining = items.filter((i) => i.status === "pending" || i.status === "processing").length;
      el.resumeDetail.textContent = `${remaining} image(s) weren't processed. Results so far are safe.`;
    }
    el.cancelBtn.classList.toggle("hidden", !running);
    el.queueList.replaceChildren(...items.map(renderQueueItem));
    el.downloadAllBtn.classList.toggle("hidden", done === 0);
    el.downloadAllLabel.textContent = `Download all (.zip)`;
    el.downloadAllBtn.disabled = running;
    el.newBatchBtn.disabled = running;
  }
  function renderQueueItem(item) {
    const row = document.createElement("div");
    row.className = "queue-item";
    const thumb = document.createElement("img");
    thumb.className = "queue-thumb";
    thumb.src = item.thumb;
    thumb.alt = "";
    const nameWrap = document.createElement("div");
    nameWrap.className = "queue-name";
    nameWrap.textContent = item.name;
    if (item.status === "error" && item.error) {
      const err2 = document.createElement("span");
      err2.className = "queue-error";
      err2.textContent = item.error;
      err2.title = item.error;
      nameWrap.appendChild(err2);
    }
    row.append(thumb, nameWrap, renderStatusChip(item));
    if (item.status === "done") {
      row.appendChild(renderDownloadButton(item));
    }
    return row;
  }
  function renderStatusChip(item) {
    const chip = document.createElement("span");
    chip.className = `status-chip ${item.status}`;
    if (item.status === "pending") {
      chip.textContent = "Waiting";
    } else if (item.status === "processing") {
      const spinner = document.createElement("span");
      spinner.className = "chip-spinner";
      const pct = batchState?.current?.id === item.id ? ` ${Math.round(batchState.current.pct || 0)}%` : "";
      chip.append(spinner, document.createTextNode(`Processing${pct}`));
    } else if (item.status === "done") {
      chip.textContent = "Done";
    } else {
      chip.textContent = "Failed";
    }
    return chip;
  }
  function renderDownloadButton(item) {
    const btn = document.createElement("button");
    btn.className = "item-download";
    btn.title = "Download";
    btn.setAttribute("aria-label", `Download ${outputName(item.name)}`);
    btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
    btn.addEventListener("click", async () => {
      const record = await getResult(item.id);
      if (record?.blob)
        triggerDownload(record.blob, outputName(record.name));
    });
    return btn;
  }
  function openLightbox(item) {
    el.lightboxImage.src = item.fullUrl;
    el.lightboxLabel.textContent = item.name;
    el.lightbox.classList.add("active");
  }
  function closeLightbox() {
    el.lightbox.classList.remove("active");
  }
  var cropState = {
    itemId: null,
    imageWidth: 0,
    imageHeight: 0,
    displayWidth: 0,
    displayHeight: 0,
    selection: { x: 0, y: 0, width: 0, height: 0 },
    isDragging: false,
    dragType: null,
    dragStart: { x: 0, y: 0 },
    selectionStart: { x: 0, y: 0, width: 0, height: 0 }
  };
  function openCropModal(itemId) {
    const item = staged.find((i) => i.id === itemId);
    if (!item)
      return;
    cropState.itemId = itemId;
    el.cropImage.src = "";
    el.cropImage.src = item.fullUrl;
    el.cropImage.onload = () => {
      cropState.imageWidth = el.cropImage.naturalWidth;
      cropState.imageHeight = el.cropImage.naturalHeight;
      cropState.displayWidth = el.cropImage.offsetWidth;
      cropState.displayHeight = el.cropImage.offsetHeight;
      resetCropSelection();
    };
    el.cropModal.classList.add("active");
  }
  function closeCropModal() {
    el.cropModal.classList.remove("active");
    cropState.isDragging = false;
  }
  function resetCropSelection() {
    cropState.selection = {
      x: 0,
      y: 0,
      width: cropState.displayWidth,
      height: cropState.displayHeight
    };
    updateCropSelectionUI();
  }
  function updateCropSelectionUI() {
    const sel = cropState.selection;
    el.cropSelection.style.left = `${sel.x}px`;
    el.cropSelection.style.top = `${sel.y}px`;
    el.cropSelection.style.width = `${sel.width}px`;
    el.cropSelection.style.height = `${sel.height}px`;
  }
  function handleCropMouseDown(e) {
    const target = e.target;
    if (target.classList.contains("crop-handle")) {
      cropState.isDragging = true;
      cropState.dragType = target.dataset.handle;
    } else if (target === el.cropSelection || target.closest(".crop-selection")) {
      cropState.isDragging = true;
      cropState.dragType = "move";
    } else {
      return;
    }
    cropState.dragStart = { x: e.clientX, y: e.clientY };
    cropState.selectionStart = { ...cropState.selection };
    e.preventDefault();
  }
  function handleCropMouseMove(e) {
    if (!cropState.isDragging)
      return;
    const dx = e.clientX - cropState.dragStart.x;
    const dy = e.clientY - cropState.dragStart.y;
    const start = cropState.selectionStart;
    const minSize = 20;
    let newX = start.x;
    let newY = start.y;
    let newWidth = start.width;
    let newHeight = start.height;
    if (cropState.dragType === "move") {
      newX = Math.max(0, Math.min(cropState.displayWidth - start.width, start.x + dx));
      newY = Math.max(0, Math.min(cropState.displayHeight - start.height, start.y + dy));
    } else {
      const handle = cropState.dragType;
      if (handle.includes("w")) {
        const maxDx = start.width - minSize;
        const clampedDx = Math.max(-start.x, Math.min(maxDx, dx));
        newX = start.x + clampedDx;
        newWidth = start.width - clampedDx;
      }
      if (handle.includes("e")) {
        newWidth = Math.max(minSize, Math.min(cropState.displayWidth - start.x, start.width + dx));
      }
      if (handle.includes("n")) {
        const maxDy = start.height - minSize;
        const clampedDy = Math.max(-start.y, Math.min(maxDy, dy));
        newY = start.y + clampedDy;
        newHeight = start.height - clampedDy;
      }
      if (handle.includes("s")) {
        newHeight = Math.max(minSize, Math.min(cropState.displayHeight - start.y, start.height + dy));
      }
    }
    cropState.selection = { x: newX, y: newY, width: newWidth, height: newHeight };
    updateCropSelectionUI();
  }
  function handleCropMouseUp() {
    cropState.isDragging = false;
    cropState.dragType = null;
  }
  async function applyCrop() {
    const sel = cropState.selection;
    const item = staged.find((i) => i.id === cropState.itemId);
    const scaleX = cropState.imageWidth / cropState.displayWidth;
    const scaleY = cropState.imageHeight / cropState.displayHeight;
    const cropX = Math.round(sel.x * scaleX);
    const cropY = Math.round(sel.y * scaleY);
    const cropWidth = Math.round(sel.width * scaleX);
    const cropHeight = Math.round(sel.height * scaleY);
    const cropCanvas = document.createElement("canvas");
    cropCanvas.width = cropWidth;
    cropCanvas.height = cropHeight;
    const ctx = cropCanvas.getContext("2d");
    ctx.drawImage(
      el.cropImage,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    );
    closeCropModal();
    if (!item)
      return;
    try {
      const croppedDataUrl = cropCanvas.toDataURL("image/png");
      const blob = await (await fetch(croppedDataUrl)).blob();
      await deleteResult(item.id);
      await putInput({ id: item.id, name: item.name, blob });
      URL.revokeObjectURL(item.fullUrl);
      item.thumb = await makeThumb(blob);
      item.fullUrl = URL.createObjectURL(blob);
      renderSetup();
    } catch (e) {
      console.error("AlphaDrop: crop failed:", e);
      showError("Failed to apply crop.");
    }
  }
  function outputName(name) {
    const base = name.replace(/\.[^.]+$/, "") || "image";
    return `${base}-nobg.png`;
  }
  function uniqueName(name, used) {
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
    const base = name.replace(/\.png$/, "");
    let i = 1;
    let candidate;
    do {
      candidate = `${base} (${i}).png`;
      i++;
    } while (used.has(candidate));
    used.add(candidate);
    return candidate;
  }
  async function buildZip(files) {
    const chunks = [];
    const zip = new Zip((err2, data) => {
      if (err2)
        throw err2;
      chunks.push(data);
    });
    for (const file of files) {
      const entry = new ZipDeflate(file.name, { level: 0 });
      zip.add(entry);
      const bytes = new Uint8Array(await file.blob.arrayBuffer());
      entry.push(bytes, true);
    }
    zip.end();
    return new Blob(chunks, { type: "application/zip" });
  }
  async function downloadAll() {
    el.downloadAllBtn.disabled = true;
    el.downloadAllLabel.textContent = "Preparing zip\u2026";
    try {
      const results = await getAllResults();
      const used = /* @__PURE__ */ new Set();
      const files = results.filter((r) => r?.blob).map((r) => ({ name: uniqueName(outputName(r.name), used), blob: r.blob }));
      if (files.length === 0)
        return;
      const blob = await buildZip(files);
      triggerDownload(blob, ZIP_FILENAME);
    } catch (e) {
      console.error("AlphaDrop: zip creation failed:", e);
      showError("Failed to create zip. Try downloading images individually.");
    } finally {
      el.downloadAllBtn.disabled = false;
      el.downloadAllLabel.textContent = "Download all (.zip)";
    }
  }
  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  async function newBatch() {
    if (batchState?.processing && offscreenActive)
      return;
    const hasResults = batchState?.items?.some((i) => i.status === "done");
    if (hasResults && !window.confirm("Discard this batch and its downloaded-ready results?")) {
      return;
    }
    await chrome.storage.local.remove(BATCH_STATE_KEY);
    await clearAllBatchData();
    batchState = null;
    offscreenActive = false;
    for (const item of staged) {
      if (item.fullUrl)
        URL.revokeObjectURL(item.fullUrl);
    }
    staged = [];
    showSetup();
  }
  var errorTimer = null;
  function showError(message) {
    el.errorBanner.textContent = message;
    el.errorBanner.classList.remove("hidden");
    clearTimeout(errorTimer);
    errorTimer = setTimeout(() => el.errorBanner.classList.add("hidden"), 5e3);
  }
  function wireEvents() {
    el.dropZone.addEventListener("click", () => el.fileInput.click());
    el.dropZone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ")
        el.fileInput.click();
    });
    el.selectBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      el.fileInput.click();
    });
    el.fileInput.addEventListener("change", (e) => {
      addFiles(e.target.files);
      e.target.value = "";
    });
    el.dropZone.addEventListener("dragover", (e) => {
      e.preventDefault();
      el.dropZone.classList.add("drag-over");
    });
    el.dropZone.addEventListener("dragleave", () => {
      el.dropZone.classList.remove("drag-over");
    });
    el.dropZone.addEventListener("drop", (e) => {
      e.preventDefault();
      el.dropZone.classList.remove("drag-over");
      if (e.dataTransfer?.files?.length)
        addFiles(e.dataTransfer.files);
    });
    el.clearStaged.addEventListener("click", async () => {
      for (const item of staged) {
        await deleteItem(item.id);
        if (item.fullUrl)
          URL.revokeObjectURL(item.fullUrl);
      }
      staged = [];
      renderSetup();
    });
    el.lightboxClose.addEventListener("click", closeLightbox);
    el.lightbox.addEventListener("click", (e) => {
      if (e.target === el.lightbox)
        closeLightbox();
    });
    el.cropCancel.addEventListener("click", closeCropModal);
    el.cropReset.addEventListener("click", resetCropSelection);
    el.cropApply.addEventListener("click", applyCrop);
    el.cropImageContainer.addEventListener("mousedown", handleCropMouseDown);
    document.addEventListener("mousemove", handleCropMouseMove);
    document.addEventListener("mouseup", handleCropMouseUp);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape")
        return;
      if (el.cropModal.classList.contains("active"))
        closeCropModal();
      else if (el.lightbox.classList.contains("active"))
        closeLightbox();
    });
    el.methodPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        el.methodPills.forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        method = pill.dataset.method;
      });
    });
    el.startBtn.addEventListener("click", startBatch);
    el.resumeBtn.addEventListener("click", resumeBatch);
    el.cancelBtn.addEventListener("click", cancelBatch);
    el.downloadAllBtn.addEventListener("click", downloadAll);
    el.newBatchBtn.addEventListener("click", newBatch);
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace !== "local" || !changes.batchState)
        return;
      batchState = changes.batchState.newValue || null;
      if (!batchState) {
        staged = [];
        showSetup();
        return;
      }
      renderRun();
    });
  }
  async function init() {
    el.maxCount.textContent = MAX_BATCH_SIZE;
    wireEvents();
    const stored = await chrome.storage.local.get(BATCH_STATE_KEY);
    batchState = stored[BATCH_STATE_KEY] || null;
    if (!batchState) {
      showSetup();
      return;
    }
    showRun();
    await ensureOffscreen();
    const status = await sendRuntime({ type: "BATCH_STATUS" });
    offscreenActive = Boolean(status?.active);
    if (status?.state)
      batchState = status.state;
    renderRun();
  }
  init();
})();
