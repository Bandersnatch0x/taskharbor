/* TaskHarbor. Bundled dependency notices: LICENSES.txt */
// \0rolldown/runtime.js
var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), s = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (var c = r(i), l = 0, u = c.length, d; l < u; l++) d = c[l], !a.call(e, d) && d !== o && t(e, d, {
		get: ((e) => i[e]).bind(null, d),
		enumerable: !(s = n(i, d)) || s.enumerable
	});
	return e;
}, c = (n, r, o) => (o = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), l = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.portal"), r = Symbol.for("react.fragment"), i = Symbol.for("react.strict_mode"), a = Symbol.for("react.profiler"), o = Symbol.for("react.consumer"), s = Symbol.for("react.context"), c = Symbol.for("react.forward_ref"), l = Symbol.for("react.suspense"), u = Symbol.for("react.memo"), d = Symbol.for("react.lazy"), f = Symbol.for("react.activity"), p = Symbol.iterator;
	function m(e) {
		return typeof e != "object" || !e ? null : (e = p && e[p] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var h = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, g = Object.assign, _ = {};
	function v(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	v.prototype.isReactComponent = {}, v.prototype.setState = function(e, t) {
		if (typeof e != "object" && typeof e != "function" && e != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, e, t, "setState");
	}, v.prototype.forceUpdate = function(e) {
		this.updater.enqueueForceUpdate(this, e, "forceUpdate");
	};
	function y() {}
	y.prototype = v.prototype;
	function b(e, t, n) {
		this.props = e, this.context = t, this.refs = _, this.updater = n || h;
	}
	var x = b.prototype = new y();
	x.constructor = b, g(x, v.prototype), x.isPureReactComponent = !0;
	var S = Array.isArray;
	function C() {}
	var w = {
		H: null,
		A: null,
		T: null,
		S: null
	}, ee = Object.prototype.hasOwnProperty;
	function te(e, n, r) {
		var i = r.ref;
		return {
			$$typeof: t,
			type: e,
			key: n,
			ref: i === void 0 ? null : i,
			props: r
		};
	}
	function T(e, t) {
		return te(e.type, t, e.props);
	}
	function E(e) {
		return typeof e == "object" && !!e && e.$$typeof === t;
	}
	function ne(e) {
		var t = {
			"=": "=0",
			":": "=2"
		};
		return "$" + e.replace(/[=:]/g, function(e) {
			return t[e];
		});
	}
	var re = /\/+/g;
	function ie(e, t) {
		return typeof e == "object" && e && e.key != null ? ne("" + e.key) : t.toString(36);
	}
	function ae(e) {
		switch (e.status) {
			case "fulfilled": return e.value;
			case "rejected": throw e.reason;
			default: switch (typeof e.status == "string" ? e.then(C, C) : (e.status = "pending", e.then(function(t) {
				e.status === "pending" && (e.status = "fulfilled", e.value = t);
			}, function(t) {
				e.status === "pending" && (e.status = "rejected", e.reason = t);
			})), e.status) {
				case "fulfilled": return e.value;
				case "rejected": throw e.reason;
			}
		}
		throw e;
	}
	function D(e, r, i, a, o) {
		var s = typeof e;
		(s === "undefined" || s === "boolean") && (e = null);
		var c = !1;
		if (e === null) c = !0;
		else switch (s) {
			case "bigint":
			case "string":
			case "number":
				c = !0;
				break;
			case "object": switch (e.$$typeof) {
				case t:
				case n:
					c = !0;
					break;
				case d: return c = e._init, D(c(e._payload), r, i, a, o);
			}
		}
		if (c) return o = o(e), c = a === "" ? "." + ie(e, 0) : a, S(o) ? (i = "", c != null && (i = c.replace(re, "$&/") + "/"), D(o, r, i, "", function(e) {
			return e;
		})) : o != null && (E(o) && (o = T(o, i + (o.key == null || e && e.key === o.key ? "" : ("" + o.key).replace(re, "$&/") + "/") + c)), r.push(o)), 1;
		c = 0;
		var l = a === "" ? "." : a + ":";
		if (S(e)) for (var u = 0; u < e.length; u++) a = e[u], s = l + ie(a, u), c += D(a, r, i, s, o);
		else if (u = m(e), typeof u == "function") for (e = u.call(e), u = 0; !(a = e.next()).done;) a = a.value, s = l + ie(a, u++), c += D(a, r, i, s, o);
		else if (s === "object") {
			if (typeof e.then == "function") return D(ae(e), r, i, a, o);
			throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		}
		return c;
	}
	function oe(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return D(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function se(e) {
		if (e._status === -1) {
			var t = e._result;
			t = t(), t.then(function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 1, e._result = t);
			}, function(t) {
				(e._status === 0 || e._status === -1) && (e._status = 2, e._result = t);
			}), e._status === -1 && (e._status = 0, e._result = t);
		}
		if (e._status === 1) return e._result.default;
		throw e._result;
	}
	var O = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, k = {
		map: oe,
		forEach: function(e, t, n) {
			oe(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return oe(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return oe(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!E(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	};
	e.Activity = f, e.Children = k, e.Component = v, e.Fragment = r, e.Profiler = a, e.PureComponent = b, e.StrictMode = i, e.Suspense = l, e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = w, e.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(e) {
			return w.H.useMemoCache(e);
		}
	}, e.cache = function(e) {
		return function() {
			return e.apply(null, arguments);
		};
	}, e.cacheSignal = function() {
		return null;
	}, e.cloneElement = function(e, t, n) {
		if (e == null) throw Error("The argument must be a React element, but you passed " + e + ".");
		var r = g({}, e.props), i = e.key;
		if (t != null) for (a in t.key !== void 0 && (i = "" + t.key), t) !ee.call(t, a) || a === "key" || a === "__self" || a === "__source" || a === "ref" && t.ref === void 0 || (r[a] = t[a]);
		var a = arguments.length - 2;
		if (a === 1) r.children = n;
		else if (1 < a) {
			for (var o = Array(a), s = 0; s < a; s++) o[s] = arguments[s + 2];
			r.children = o;
		}
		return te(e.type, i, r);
	}, e.createContext = function(e) {
		return e = {
			$$typeof: s,
			_currentValue: e,
			_currentValue2: e,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		}, e.Provider = e, e.Consumer = {
			$$typeof: o,
			_context: e
		}, e;
	}, e.createElement = function(e, t, n) {
		var r, i = {}, a = null;
		if (t != null) for (r in t.key !== void 0 && (a = "" + t.key), t) ee.call(t, r) && r !== "key" && r !== "__self" && r !== "__source" && (i[r] = t[r]);
		var o = arguments.length - 2;
		if (o === 1) i.children = n;
		else if (1 < o) {
			for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
			i.children = s;
		}
		if (e && e.defaultProps) for (r in o = e.defaultProps, o) i[r] === void 0 && (i[r] = o[r]);
		return te(e, a, i);
	}, e.createRef = function() {
		return { current: null };
	}, e.forwardRef = function(e) {
		return {
			$$typeof: c,
			render: e
		};
	}, e.isValidElement = E, e.lazy = function(e) {
		return {
			$$typeof: d,
			_payload: {
				_status: -1,
				_result: e
			},
			_init: se
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = function(e) {
		var t = w.T, n = {};
		w.T = n;
		try {
			var r = e(), i = w.S;
			i !== null && i(n, r), typeof r == "object" && r && typeof r.then == "function" && r.then(C, O);
		} catch (e) {
			O(e);
		} finally {
			t !== null && n.types !== null && (t.types = n.types), w.T = t;
		}
	}, e.unstable_useCacheRefresh = function() {
		return w.H.useCacheRefresh();
	}, e.use = function(e) {
		return w.H.use(e);
	}, e.useActionState = function(e, t, n) {
		return w.H.useActionState(e, t, n);
	}, e.useCallback = function(e, t) {
		return w.H.useCallback(e, t);
	}, e.useContext = function(e) {
		return w.H.useContext(e);
	}, e.useDebugValue = function() {}, e.useDeferredValue = function(e, t) {
		return w.H.useDeferredValue(e, t);
	}, e.useEffect = function(e, t) {
		return w.H.useEffect(e, t);
	}, e.useEffectEvent = function(e) {
		return w.H.useEffectEvent(e);
	}, e.useId = function() {
		return w.H.useId();
	}, e.useImperativeHandle = function(e, t, n) {
		return w.H.useImperativeHandle(e, t, n);
	}, e.useInsertionEffect = function(e, t) {
		return w.H.useInsertionEffect(e, t);
	}, e.useLayoutEffect = function(e, t) {
		return w.H.useLayoutEffect(e, t);
	}, e.useMemo = function(e, t) {
		return w.H.useMemo(e, t);
	}, e.useOptimistic = function(e, t) {
		return w.H.useOptimistic(e, t);
	}, e.useReducer = function(e, t, n) {
		return w.H.useReducer(e, t, n);
	}, e.useRef = function(e) {
		return w.H.useRef(e);
	}, e.useState = function(e) {
		return w.H.useState(e);
	}, e.useSyncExternalStore = function(e, t, n) {
		return w.H.useSyncExternalStore(e, t, n);
	}, e.useTransition = function() {
		return w.H.useTransition();
	}, e.version = "19.2.9";
})), u = /* @__PURE__ */ o(((e, t) => {
	t.exports = l();
})), d = /* @__PURE__ */ o(((e) => {
	function t(e, t) {
		var n = e.length;
		e.push(t);
		a: for (; 0 < n;) {
			var r = n - 1 >>> 1, a = e[r];
			if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
			else break a;
		}
	}
	function n(e) {
		return e.length === 0 ? null : e[0];
	}
	function r(e) {
		if (e.length === 0) return null;
		var t = e[0], n = e.pop();
		if (n !== t) {
			e[0] = n;
			a: for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
				var s = 2 * (r + 1) - 1, c = e[s], l = s + 1, u = e[l];
				if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
				else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
				else break a;
			}
		}
		return t;
	}
	function i(e, t) {
		var n = e.sortIndex - t.sortIndex;
		return n === 0 ? e.id - t.id : n;
	}
	if (e.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
		var a = performance;
		e.unstable_now = function() {
			return a.now();
		};
	} else {
		var o = Date, s = o.now();
		e.unstable_now = function() {
			return o.now() - s;
		};
	}
	var c = [], l = [], u = 1, d = null, f = 3, p = !1, m = !1, h = !1, g = !1, _ = typeof setTimeout == "function" ? setTimeout : null, v = typeof clearTimeout == "function" ? clearTimeout : null, y = typeof setImmediate < "u" ? setImmediate : null;
	function b(e) {
		for (var i = n(l); i !== null;) {
			if (i.callback === null) r(l);
			else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
			else break;
			i = n(l);
		}
	}
	function x(e) {
		if (h = !1, b(e), !m) {
			if (n(c) !== null) m = !0, S || (S = !0, E());
			else {
				var t = n(l);
				t !== null && ie(x, t.startTime - e);
			}
		}
	}
	var S = !1, C = -1, w = 5, ee = -1;
	function te() {
		return g ? !0 : !(e.unstable_now() - ee < w);
	}
	function T() {
		if (g = !1, S) {
			var t = e.unstable_now();
			ee = t;
			var i = !0;
			try {
				a: {
					m = !1, h && (h = !1, v(C), C = -1), p = !0;
					var a = f;
					try {
						b: {
							for (b(t), d = n(c); d !== null && !(d.expirationTime > t && te());) {
								var o = d.callback;
								if (typeof o == "function") {
									d.callback = null, f = d.priorityLevel;
									var s = o(d.expirationTime <= t);
									if (t = e.unstable_now(), typeof s == "function") {
										d.callback = s, b(t), i = !0;
										break b;
									}
									d === n(c) && r(c), b(t);
								} else r(c);
								d = n(c);
							}
							if (d !== null) i = !0;
							else {
								var u = n(l);
								u !== null && ie(x, u.startTime - t), i = !1;
							}
						}
						break a;
					} finally {
						d = null, f = a, p = !1;
					}
					i = void 0;
				}
			} finally {
				i ? E() : S = !1;
			}
		}
	}
	var E;
	if (typeof y == "function") E = function() {
		y(T);
	};
	else if (typeof MessageChannel < "u") {
		var ne = new MessageChannel(), re = ne.port2;
		ne.port1.onmessage = T, E = function() {
			re.postMessage(null);
		};
	} else E = function() {
		_(T, 0);
	};
	function ie(t, n) {
		C = _(function() {
			t(e.unstable_now());
		}, n);
	}
	e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
		e.callback = null;
	}, e.unstable_forceFrameRate = function(e) {
		0 > e || 125 < e ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : w = 0 < e ? Math.floor(1e3 / e) : 5;
	}, e.unstable_getCurrentPriorityLevel = function() {
		return f;
	}, e.unstable_next = function(e) {
		switch (f) {
			case 1:
			case 2:
			case 3:
				var t = 3;
				break;
			default: t = f;
		}
		var n = f;
		f = t;
		try {
			return e();
		} finally {
			f = n;
		}
	}, e.unstable_requestPaint = function() {
		g = !0;
	}, e.unstable_runWithPriority = function(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: e = 3;
		}
		var n = f;
		f = e;
		try {
			return t();
		} finally {
			f = n;
		}
	}, e.unstable_scheduleCallback = function(r, i, a) {
		var o = e.unstable_now();
		switch (typeof a == "object" && a ? (a = a.delay, a = typeof a == "number" && 0 < a ? o + a : o) : a = o, r) {
			case 1:
				var s = -1;
				break;
			case 2:
				s = 250;
				break;
			case 5:
				s = 1073741823;
				break;
			case 4:
				s = 1e4;
				break;
			default: s = 5e3;
		}
		return s = a + s, r = {
			id: u++,
			callback: i,
			priorityLevel: r,
			startTime: a,
			expirationTime: s,
			sortIndex: -1
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (v(C), C = -1) : h = !0, ie(x, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, S || (S = !0, E()))), r;
	}, e.unstable_shouldYield = te, e.unstable_wrapCallback = function(e) {
		var t = f;
		return function() {
			var n = f;
			f = t;
			try {
				return e.apply(this, arguments);
			} finally {
				f = n;
			}
		};
	};
})), f = /* @__PURE__ */ o(((e, t) => {
	t.exports = d();
})), p = /* @__PURE__ */ o(((e) => {
	var t = u();
	function n(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function r() {}
	var i = {
		d: {
			f: r,
			r: function() {
				throw Error(n(522));
			},
			D: r,
			C: r,
			L: r,
			m: r,
			X: r,
			S: r,
			M: r
		},
		p: 0,
		findDOMNode: null
	}, a = Symbol.for("react.portal");
	function o(e, t, n) {
		var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
		return {
			$$typeof: a,
			key: r == null ? null : "" + r,
			children: e,
			containerInfo: t,
			implementation: n
		};
	}
	var s = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function c(e, t) {
		if (e === "font") return "";
		if (typeof t == "string") return t === "use-credentials" ? t : "";
	}
	e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = i, e.createPortal = function(e, t) {
		var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
		if (!t || t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11) throw Error(n(299));
		return o(e, t, null, r);
	}, e.flushSync = function(e) {
		var t = s.T, n = i.p;
		try {
			if (s.T = null, i.p = 2, e) return e();
		} finally {
			s.T = t, i.p = n, i.d.f();
		}
	}, e.preconnect = function(e, t) {
		typeof e == "string" && (t ? (t = t.crossOrigin, t = typeof t == "string" ? t === "use-credentials" ? t : "" : void 0) : t = null, i.d.C(e, t));
	}, e.prefetchDNS = function(e) {
		typeof e == "string" && i.d.D(e);
	}, e.preinit = function(e, t) {
		if (typeof e == "string" && t && typeof t.as == "string") {
			var n = t.as, r = c(n, t.crossOrigin), a = typeof t.integrity == "string" ? t.integrity : void 0, o = typeof t.fetchPriority == "string" ? t.fetchPriority : void 0;
			n === "style" ? i.d.S(e, typeof t.precedence == "string" ? t.precedence : void 0, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o
			}) : n === "script" && i.d.X(e, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0
			});
		}
	}, e.preinitModule = function(e, t) {
		if (typeof e == "string") {
			if (typeof t == "object" && t) {
				if (t.as == null || t.as === "script") {
					var n = c(t.as, t.crossOrigin);
					i.d.M(e, {
						crossOrigin: n,
						integrity: typeof t.integrity == "string" ? t.integrity : void 0,
						nonce: typeof t.nonce == "string" ? t.nonce : void 0
					});
				}
			} else t ?? i.d.M(e);
		}
	}, e.preload = function(e, t) {
		if (typeof e == "string" && typeof t == "object" && t && typeof t.as == "string") {
			var n = t.as, r = c(n, t.crossOrigin);
			i.d.L(e, n, {
				crossOrigin: r,
				integrity: typeof t.integrity == "string" ? t.integrity : void 0,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0,
				type: typeof t.type == "string" ? t.type : void 0,
				fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0,
				referrerPolicy: typeof t.referrerPolicy == "string" ? t.referrerPolicy : void 0,
				imageSrcSet: typeof t.imageSrcSet == "string" ? t.imageSrcSet : void 0,
				imageSizes: typeof t.imageSizes == "string" ? t.imageSizes : void 0,
				media: typeof t.media == "string" ? t.media : void 0
			});
		}
	}, e.preloadModule = function(e, t) {
		if (typeof e == "string") {
			if (t) {
				var n = c(t.as, t.crossOrigin);
				i.d.m(e, {
					as: typeof t.as == "string" && t.as !== "script" ? t.as : void 0,
					crossOrigin: n,
					integrity: typeof t.integrity == "string" ? t.integrity : void 0
				});
			} else i.d.m(e);
		}
	}, e.requestFormReset = function(e) {
		i.d.r(e);
	}, e.unstable_batchedUpdates = function(e, t) {
		return e(t);
	}, e.useFormState = function(e, t, n) {
		return s.H.useFormState(e, t, n);
	}, e.useFormStatus = function() {
		return s.H.useHostTransitionStatus();
	}, e.version = "19.2.9";
})), m = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = p();
})), h = /* @__PURE__ */ o(((e) => {
	var t = f(), n = u(), r = m();
	function i(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function a(e) {
		return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
	}
	function o(e) {
		var t = e, n = e;
		if (e.alternate) for (; t.return;) t = t.return;
		else {
			e = t;
			do
				t = e, t.flags & 4098 && (n = t.return), e = t.return;
			while (e);
		}
		return t.tag === 3 ? n : null;
	}
	function s(e) {
		if (e.tag === 13) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function c(e) {
		if (e.tag === 31) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function l(e) {
		if (o(e) !== e) throw Error(i(188));
	}
	function d(e) {
		var t = e.alternate;
		if (!t) {
			if (t = o(e), t === null) throw Error(i(188));
			return t === e ? e : null;
		}
		for (var n = e, r = t;;) {
			var a = n.return;
			if (a === null) break;
			var s = a.alternate;
			if (s === null) {
				if (r = a.return, r !== null) {
					n = r;
					continue;
				}
				break;
			}
			if (a.child === s.child) {
				for (s = a.child; s;) {
					if (s === n) return l(a), e;
					if (s === r) return l(a), t;
					s = s.sibling;
				}
				throw Error(i(188));
			}
			if (n.return !== r.return) n = a, r = s;
			else {
				for (var c = !1, u = a.child; u;) {
					if (u === n) {
						c = !0, n = a, r = s;
						break;
					}
					if (u === r) {
						c = !0, r = a, n = s;
						break;
					}
					u = u.sibling;
				}
				if (!c) {
					for (u = s.child; u;) {
						if (u === n) {
							c = !0, n = s, r = a;
							break;
						}
						if (u === r) {
							c = !0, r = s, n = a;
							break;
						}
						u = u.sibling;
					}
					if (!c) throw Error(i(189));
				}
			}
			if (n.alternate !== r) throw Error(i(190));
		}
		if (n.tag !== 3) throw Error(i(188));
		return n.stateNode.current === n ? e : t;
	}
	function p(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e;
		for (e = e.child; e !== null;) {
			if (t = p(e), t !== null) return t;
			e = e.sibling;
		}
		return null;
	}
	var h = Object.assign, g = Symbol.for("react.element"), _ = Symbol.for("react.transitional.element"), v = Symbol.for("react.portal"), y = Symbol.for("react.fragment"), b = Symbol.for("react.strict_mode"), x = Symbol.for("react.profiler"), S = Symbol.for("react.consumer"), C = Symbol.for("react.context"), w = Symbol.for("react.forward_ref"), ee = Symbol.for("react.suspense"), te = Symbol.for("react.suspense_list"), T = Symbol.for("react.memo"), E = Symbol.for("react.lazy"), ne = Symbol.for("react.activity"), re = Symbol.for("react.memo_cache_sentinel"), ie = Symbol.iterator;
	function ae(e) {
		return typeof e != "object" || !e ? null : (e = ie && e[ie] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var D = Symbol.for("react.client.reference");
	function oe(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.$$typeof === D ? null : e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case y: return "Fragment";
			case x: return "Profiler";
			case b: return "StrictMode";
			case ee: return "Suspense";
			case te: return "SuspenseList";
			case ne: return "Activity";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case v: return "Portal";
			case C: return e.displayName || "Context";
			case S: return (e._context.displayName || "Context") + ".Consumer";
			case w:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "", e === "" ? "ForwardRef" : "ForwardRef(" + e + ")"), e;
			case T: return t = e.displayName || null, t === null ? oe(e.type) || "Memo" : t;
			case E:
				t = e._payload, e = e._init;
				try {
					return oe(e(t));
				} catch {}
		}
		return null;
	}
	var se = Array.isArray, O = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, k = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, ce = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, le = [], ue = -1;
	function de(e) {
		return { current: e };
	}
	function fe(e) {
		0 > ue || (e.current = le[ue], le[ue] = null, ue--);
	}
	function A(e, t) {
		ue++, le[ue] = e.current, e.current = t;
	}
	var j = de(null), pe = de(null), me = de(null), he = de(null);
	function ge(e, t) {
		switch (A(me, t), A(pe, e), A(j, null), t.nodeType) {
			case 9:
			case 11:
				e = (e = t.documentElement) && (e = e.namespaceURI) ? Vd(e) : 0;
				break;
			default: if (e = t.tagName, t = t.namespaceURI) t = Vd(t), e = Hd(t, e);
			else switch (e) {
				case "svg":
					e = 1;
					break;
				case "math":
					e = 2;
					break;
				default: e = 0;
			}
		}
		fe(j), A(j, e);
	}
	function M() {
		fe(j), fe(pe), fe(me);
	}
	function _e(e) {
		e.memoizedState !== null && A(he, e);
		var t = j.current, n = Hd(t, e.type);
		t !== n && (A(pe, e), A(j, n));
	}
	function ve(e) {
		pe.current === e && (fe(j), fe(pe)), he.current === e && (fe(he), Qf._currentValue = ce);
	}
	var ye, be;
	function xe(e) {
		if (ye === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			ye = t && t[1] || "", be = -1 < e.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + ye + e + be;
	}
	var N = !1;
	function Se(e, t) {
		if (!e || N) return "";
		N = !0;
		var n = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var r = { DetermineComponentFrameRoot: function() {
				try {
					if (t) {
						var n = function() {
							throw Error();
						};
						if (Object.defineProperty(n.prototype, "props", { set: function() {
							throw Error();
						} }), typeof Reflect == "object" && Reflect.construct) {
							try {
								Reflect.construct(n, []);
							} catch (e) {
								var r = e;
							}
							Reflect.construct(e, [], n);
						} else {
							try {
								n.call();
							} catch (e) {
								r = e;
							}
							e.call(n.prototype);
						}
					} else {
						try {
							throw Error();
						} catch (e) {
							r = e;
						}
						(n = e()) && typeof n.catch == "function" && n.catch(function() {});
					}
				} catch (e) {
					if (e && r && typeof e.stack == "string") return [e.stack, r.stack];
				}
				return [null, null];
			} };
			r.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var i = Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot, "name");
			i && i.configurable && Object.defineProperty(r.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var a = r.DetermineComponentFrameRoot(), o = a[0], s = a[1];
			if (o && s) {
				var c = o.split("\n"), l = s.split("\n");
				for (i = r = 0; r < c.length && !c[r].includes("DetermineComponentFrameRoot");) r++;
				for (; i < l.length && !l[i].includes("DetermineComponentFrameRoot");) i++;
				if (r === c.length || i === l.length) for (r = c.length - 1, i = l.length - 1; 1 <= r && 0 <= i && c[r] !== l[i];) i--;
				for (; 1 <= r && 0 <= i; r--, i--) if (c[r] !== l[i]) {
					if (r !== 1 || i !== 1) do
						if (r--, i--, 0 > i || c[r] !== l[i]) {
							var u = "\n" + c[r].replace(" at new ", " at ");
							return e.displayName && u.includes("<anonymous>") && (u = u.replace("<anonymous>", e.displayName)), u;
						}
					while (1 <= r && 0 <= i);
					break;
				}
			}
		} finally {
			N = !1, Error.prepareStackTrace = n;
		}
		return (n = e ? e.displayName || e.name : "") ? xe(n) : "";
	}
	function Ce(e, t) {
		switch (e.tag) {
			case 26:
			case 27:
			case 5: return xe(e.type);
			case 16: return xe("Lazy");
			case 13: return e.child !== t && t !== null ? xe("Suspense Fallback") : xe("Suspense");
			case 19: return xe("SuspenseList");
			case 0:
			case 15: return Se(e.type, !1);
			case 11: return Se(e.type.render, !1);
			case 1: return Se(e.type, !0);
			case 31: return xe("Activity");
			default: return "";
		}
	}
	function we(e) {
		try {
			var t = "", n = null;
			do
				t += Ce(e, n), n = e, e = e.return;
			while (e);
			return t;
		} catch (e) {
			return "\nError generating stack: " + e.message + "\n" + e.stack;
		}
	}
	var Te = Object.prototype.hasOwnProperty, P = t.unstable_scheduleCallback, Ee = t.unstable_cancelCallback, De = t.unstable_shouldYield, Oe = t.unstable_requestPaint, F = t.unstable_now, ke = t.unstable_getCurrentPriorityLevel, Ae = t.unstable_ImmediatePriority, je = t.unstable_UserBlockingPriority, Me = t.unstable_NormalPriority, Ne = t.unstable_LowPriority, Pe = t.unstable_IdlePriority, Fe = t.log, Ie = t.unstable_setDisableYieldValue, Le = null, Re = null;
	function ze(e) {
		if (typeof Fe == "function" && Ie(e), Re && typeof Re.setStrictMode == "function") try {
			Re.setStrictMode(Le, e);
		} catch {}
	}
	var Be = Math.clz32 ? Math.clz32 : Ue, Ve = Math.log, He = Math.LN2;
	function Ue(e) {
		return e >>>= 0, e === 0 ? 32 : 31 - (Ve(e) / He | 0) | 0;
	}
	var We = 256, Ge = 262144, Ke = 4194304;
	function qe(e) {
		var t = e & 42;
		if (t !== 0) return t;
		switch (e & -e) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return e & 261888;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return e & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return e & 62914560;
			case 67108864: return 67108864;
			case 134217728: return 134217728;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 1073741824: return 0;
			default: return e;
		}
	}
	function Je(e, t, n) {
		var r = e.pendingLanes;
		if (r === 0) return 0;
		var i = 0, a = e.suspendedLanes, o = e.pingedLanes;
		e = e.warmLanes;
		var s = r & 134217727;
		return s === 0 ? (s = r & ~a, s === 0 ? o === 0 ? n || (n = r & ~e, n !== 0 && (i = qe(n))) : i = qe(o) : i = qe(s)) : (r = s & ~a, r === 0 ? (o &= s, o === 0 ? n || (n = s & ~e, n !== 0 && (i = qe(n))) : i = qe(o)) : i = qe(r)), i === 0 ? 0 : t !== 0 && t !== i && (t & a) === 0 && (a = i & -i, n = t & -t, a >= n || a === 32 && n & 4194048) ? t : i;
	}
	function Ye(e, t) {
		return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
	}
	function Xe(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return t + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return t + 5e3;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return -1;
			case 67108864:
			case 134217728:
			case 268435456:
			case 536870912:
			case 1073741824: return -1;
			default: return -1;
		}
	}
	function Ze() {
		var e = Ke;
		return Ke <<= 1, !(Ke & 62914560) && (Ke = 4194304), e;
	}
	function Qe(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function $e(e, t) {
		e.pendingLanes |= t, t !== 268435456 && (e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0);
	}
	function et(e, t, n, r, i, a) {
		var o = e.pendingLanes;
		e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0, e.expiredLanes &= n, e.entangledLanes &= n, e.errorRecoveryDisabledLanes &= n, e.shellSuspendCounter = 0;
		var s = e.entanglements, c = e.expirationTimes, l = e.hiddenUpdates;
		for (n = o & ~n; 0 < n;) {
			var u = 31 - Be(n), d = 1 << u;
			s[u] = 0, c[u] = -1;
			var f = l[u];
			if (f !== null) for (l[u] = null, u = 0; u < f.length; u++) {
				var p = f[u];
				p !== null && (p.lane &= -536870913);
			}
			n &= ~d;
		}
		r !== 0 && tt(e, r, 0), a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
	}
	function tt(e, t, n) {
		e.pendingLanes |= t, e.suspendedLanes &= ~t;
		var r = 31 - Be(t);
		e.entangledLanes |= t, e.entanglements[r] = e.entanglements[r] | 1073741824 | n & 261930;
	}
	function nt(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - Be(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	function rt(e, t) {
		var n = t & -t;
		return n = n & 42 ? 1 : it(n), (n & (e.suspendedLanes | t)) === 0 ? n : 0;
	}
	function it(e) {
		switch (e) {
			case 2:
				e = 1;
				break;
			case 8:
				e = 4;
				break;
			case 32:
				e = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				e = 128;
				break;
			case 268435456:
				e = 134217728;
				break;
			default: e = 0;
		}
		return e;
	}
	function at(e) {
		return e &= -e, 2 < e ? 8 < e ? e & 134217727 ? 32 : 268435456 : 8 : 2;
	}
	function ot() {
		var e = k.p;
		return e === 0 ? (e = window.event, e === void 0 ? 32 : mp(e.type)) : e;
	}
	function st(e, t) {
		var n = k.p;
		try {
			return k.p = e, t();
		} finally {
			k.p = n;
		}
	}
	var ct = Math.random().toString(36).slice(2), I = "__reactFiber$" + ct, lt = "__reactProps$" + ct, ut = "__reactContainer$" + ct, dt = "__reactEvents$" + ct, ft = "__reactListeners$" + ct, pt = "__reactHandles$" + ct, mt = "__reactResources$" + ct, ht = "__reactMarker$" + ct;
	function gt(e) {
		delete e[I], delete e[lt], delete e[dt], delete e[ft], delete e[pt];
	}
	function _t(e) {
		var t = e[I];
		if (t) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[ut] || n[I]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = df(e); e !== null;) {
					if (n = e[I]) return n;
					e = df(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function vt(e) {
		if (e = e[I] || e[ut]) {
			var t = e.tag;
			if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return e;
		}
		return null;
	}
	function yt(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
		throw Error(i(33));
	}
	function bt(e) {
		var t = e[mt];
		return t ||= e[mt] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		}, t;
	}
	function xt(e) {
		e[ht] = !0;
	}
	var St = /* @__PURE__ */ new Set(), Ct = {};
	function wt(e, t) {
		Tt(e, t), Tt(e + "Capture", t);
	}
	function Tt(e, t) {
		for (Ct[e] = t, e = 0; e < t.length; e++) St.add(t[e]);
	}
	var Et = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Dt = {}, Ot = {};
	function kt(e) {
		return Te.call(Ot, e) ? !0 : Te.call(Dt, e) ? !1 : Et.test(e) ? Ot[e] = !0 : (Dt[e] = !0, !1);
	}
	function At(e, t, n) {
		if (kt(t)) {
			if (n === null) e.removeAttribute(t);
			else {
				switch (typeof n) {
					case "undefined":
					case "function":
					case "symbol":
						e.removeAttribute(t);
						return;
					case "boolean":
						var r = t.toLowerCase().slice(0, 5);
						if (r !== "data-" && r !== "aria-") {
							e.removeAttribute(t);
							return;
						}
				}
				e.setAttribute(t, "" + n);
			}
		}
	}
	function jt(e, t, n) {
		if (n === null) e.removeAttribute(t);
		else {
			switch (typeof n) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(t);
					return;
			}
			e.setAttribute(t, "" + n);
		}
	}
	function Mt(e, t, n, r) {
		if (r === null) e.removeAttribute(n);
		else {
			switch (typeof r) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(n);
					return;
			}
			e.setAttributeNS(t, n, "" + r);
		}
	}
	function Nt(e) {
		switch (typeof e) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined": return e;
			case "object": return e;
			default: return "";
		}
	}
	function Pt(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function Ft(e, t, n) {
		var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
		if (!e.hasOwnProperty(t) && r !== void 0 && typeof r.get == "function" && typeof r.set == "function") {
			var i = r.get, a = r.set;
			return Object.defineProperty(e, t, {
				configurable: !0,
				get: function() {
					return i.call(this);
				},
				set: function(e) {
					n = "" + e, a.call(this, e);
				}
			}), Object.defineProperty(e, t, { enumerable: r.enumerable }), {
				getValue: function() {
					return n;
				},
				setValue: function(e) {
					n = "" + e;
				},
				stopTracking: function() {
					e._valueTracker = null, delete e[t];
				}
			};
		}
	}
	function It(e) {
		if (!e._valueTracker) {
			var t = Pt(e) ? "checked" : "value";
			e._valueTracker = Ft(e, t, "" + e[t]);
		}
	}
	function Lt(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = Pt(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n && (t.setValue(e), !0);
	}
	function Rt(e) {
		if (e ||= typeof document < "u" ? document : void 0, e === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	var zt = /[\n"\\]/g;
	function Bt(e) {
		return e.replace(zt, function(e) {
			return "\\" + e.charCodeAt(0).toString(16) + " ";
		});
	}
	function Vt(e, t, n, r, i, a, o, s) {
		e.name = "", o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" ? e.type = o : e.removeAttribute("type"), t == null ? o !== "submit" && o !== "reset" || e.removeAttribute("value") : o === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + Nt(t)) : e.value !== "" + Nt(t) && (e.value = "" + Nt(t)), t == null ? n == null ? r != null && e.removeAttribute("value") : Ut(e, o, Nt(n)) : Ut(e, o, Nt(t)), i == null && a != null && (e.defaultChecked = !!a), i != null && (e.checked = i && typeof i != "function" && typeof i != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? e.name = "" + Nt(s) : e.removeAttribute("name");
	}
	function Ht(e, t, n, r, i, a, o, s) {
		if (a != null && typeof a != "function" && typeof a != "symbol" && typeof a != "boolean" && (e.type = a), t != null || n != null) {
			if (!(a !== "submit" && a !== "reset" || t != null)) {
				It(e);
				return;
			}
			n = n == null ? "" : "" + Nt(n), t = t == null ? n : "" + Nt(t), s || t === e.value || (e.value = t), e.defaultValue = t;
		}
		r ??= i, r = typeof r != "function" && typeof r != "symbol" && !!r, e.checked = s ? e.checked : !!r, e.defaultChecked = !!r, o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" && (e.name = o), It(e);
	}
	function Ut(e, t, n) {
		t === "number" && Rt(e.ownerDocument) === e || e.defaultValue === "" + n || (e.defaultValue = "" + n);
	}
	function Wt(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + Nt(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function Gt(e, t, n) {
		t != null && (t = "" + Nt(t), t !== e.value && (e.value = t), n == null) ? e.defaultValue !== t && (e.defaultValue = t) : e.defaultValue = n == null ? "" : "" + Nt(n);
	}
	function Kt(e, t, n, r) {
		if (t == null) {
			if (r != null) {
				if (n != null) throw Error(i(92));
				if (se(r)) {
					if (1 < r.length) throw Error(i(93));
					r = r[0];
				}
				n = r;
			}
			n ??= "", t = n;
		}
		n = Nt(t), e.defaultValue = n, r = e.textContent, r === n && r !== "" && r !== null && (e.value = r), It(e);
	}
	function qt(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var Jt = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function Yt(e, t, n) {
		var r = t.indexOf("--") === 0;
		n == null || typeof n == "boolean" || n === "" ? r ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : r ? e.setProperty(t, n) : typeof n != "number" || n === 0 || Jt.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px";
	}
	function Xt(e, t, n) {
		if (t != null && typeof t != "object") throw Error(i(62));
		if (e = e.style, n != null) {
			for (var r in n) !n.hasOwnProperty(r) || t != null && t.hasOwnProperty(r) || (r.indexOf("--") === 0 ? e.setProperty(r, "") : r === "float" ? e.cssFloat = "" : e[r] = "");
			for (var a in t) r = t[a], t.hasOwnProperty(a) && n[a] !== r && Yt(e, a, r);
		} else for (var o in t) t.hasOwnProperty(o) && Yt(e, o, t[o]);
	}
	function Zt(e) {
		if (e.indexOf("-") === -1) return !1;
		switch (e) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var Qt = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]), $t = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function en(e) {
		return $t.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e;
	}
	function tn() {}
	var nn = null;
	function rn(e) {
		return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var an = null, on = null;
	function sn(e) {
		var t = vt(e);
		if (t && (e = t.stateNode)) {
			var n = e[lt] || null;
			a: switch (e = t.stateNode, t.type) {
				case "input":
					if (Vt(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name), t = n.name, n.type === "radio" && t != null) {
						for (n = e; n.parentNode;) n = n.parentNode;
						for (n = n.querySelectorAll("input[name=\"" + Bt("" + t) + "\"][type=\"radio\"]"), t = 0; t < n.length; t++) {
							var r = n[t];
							if (r !== e && r.form === e.form) {
								var a = r[lt] || null;
								if (!a) throw Error(i(90));
								Vt(r, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name);
							}
						}
						for (t = 0; t < n.length; t++) r = n[t], r.form === e.form && Lt(r);
					}
					break a;
				case "textarea":
					Gt(e, n.value, n.defaultValue);
					break a;
				case "select": t = n.value, t != null && Wt(e, !!n.multiple, t, !1);
			}
		}
	}
	var cn = !1;
	function ln(e, t, n) {
		if (cn) return e(t, n);
		cn = !0;
		try {
			return e(t);
		} finally {
			if (cn = !1, (an !== null || on !== null) && (bu(), an && (t = an, e = on, on = an = null, sn(t), e))) for (t = 0; t < e.length; t++) sn(e[t]);
		}
	}
	function un(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var r = n[lt] || null;
		if (r === null) return null;
		n = r[t];
		a: switch (t) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(r = !r.disabled) || (e = e.type, r = e !== "button" && e !== "input" && e !== "select" && e !== "textarea"), e = !r;
				break a;
			default: e = !1;
		}
		if (e) return null;
		if (n && typeof n != "function") throw Error(i(231, t, typeof n));
		return n;
	}
	var dn = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0, fn = !1;
	if (dn) try {
		var pn = {};
		Object.defineProperty(pn, "passive", { get: function() {
			fn = !0;
		} }), window.addEventListener("test", pn, pn), window.removeEventListener("test", pn, pn);
	} catch {
		fn = !1;
	}
	var mn = null, hn = null, gn = null;
	function _n() {
		if (gn) return gn;
		var e, t = hn, n = t.length, r, i = "value" in mn ? mn.value : mn.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return gn = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function vn(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function yn() {
		return !0;
	}
	function bn() {
		return !1;
	}
	function xn(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? yn : bn, this.isPropagationStopped = bn, this;
		}
		return h(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = yn);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = yn);
			},
			persist: function() {},
			isPersistent: yn
		}), t;
	}
	var Sn = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, Cn = xn(Sn), wn = h({}, Sn, {
		view: 0,
		detail: 0
	}), Tn = xn(wn), En, Dn, On, kn = h({}, wn, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: Bn,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== On && (On && e.type === "mousemove" ? (En = e.screenX - On.screenX, Dn = e.screenY - On.screenY) : Dn = En = 0, On = e), En);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : Dn;
		}
	}), An = xn(kn), jn = xn(h({}, kn, { dataTransfer: 0 })), Mn = xn(h({}, wn, { relatedTarget: 0 })), Nn = xn(h({}, Sn, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Pn = xn(h({}, Sn, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), Fn = xn(h({}, Sn, { data: 0 })), In = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, Ln = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, Rn = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function zn(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = Rn[e]) ? !!t[e] : !1;
	}
	function Bn() {
		return zn;
	}
	var Vn = xn(h({}, wn, {
		key: function(e) {
			if (e.key) {
				var t = In[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = vn(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Ln[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: Bn,
		charCode: function(e) {
			return e.type === "keypress" ? vn(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? vn(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), Hn = xn(h({}, kn, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), Un = xn(h({}, wn, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: Bn
	})), Wn = xn(h({}, Sn, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Gn = xn(h({}, kn, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), Kn = xn(h({}, Sn, {
		newState: 0,
		oldState: 0
	})), qn = [
		9,
		13,
		27,
		32
	], Jn = dn && "CompositionEvent" in window, Yn = null;
	dn && "documentMode" in document && (Yn = document.documentMode);
	var Xn = dn && "TextEvent" in window && !Yn, Zn = dn && (!Jn || Yn && 8 < Yn && 11 >= Yn), Qn = " ", $n = !1;
	function er(e, t) {
		switch (e) {
			case "keyup": return qn.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function tr(e) {
		return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
	}
	var nr = !1;
	function rr(e, t) {
		switch (e) {
			case "compositionend": return tr(t);
			case "keypress": return t.which === 32 ? ($n = !0, Qn) : null;
			case "textInput": return e = t.data, e === Qn && $n ? null : e;
			default: return null;
		}
	}
	function ir(e, t) {
		if (nr) return e === "compositionend" || !Jn && er(e, t) ? (e = _n(), gn = hn = mn = null, nr = !1, e) : null;
		switch (e) {
			case "paste": return null;
			case "keypress":
				if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
					if (t.char && 1 < t.char.length) return t.char;
					if (t.which) return String.fromCharCode(t.which);
				}
				return null;
			case "compositionend": return Zn && t.locale !== "ko" ? null : t.data;
			default: return null;
		}
	}
	var ar = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function or(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!ar[e.type] : t === "textarea";
	}
	function sr(e, t, n, r) {
		an ? on ? on.push(r) : on = [r] : an = r, t = Ed(t, "onChange"), 0 < t.length && (n = new Cn("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var cr = null, lr = null;
	function ur(e) {
		yd(e, 0);
	}
	function dr(e) {
		if (Lt(yt(e))) return e;
	}
	function fr(e, t) {
		if (e === "change") return t;
	}
	var pr = !1;
	if (dn) {
		var mr;
		if (dn) {
			var hr = "oninput" in document;
			if (!hr) {
				var gr = document.createElement("div");
				gr.setAttribute("oninput", "return;"), hr = typeof gr.oninput == "function";
			}
			mr = hr;
		} else mr = !1;
		pr = mr && (!document.documentMode || 9 < document.documentMode);
	}
	function _r() {
		cr && (cr.detachEvent("onpropertychange", vr), lr = cr = null);
	}
	function vr(e) {
		if (e.propertyName === "value" && dr(lr)) {
			var t = [];
			sr(t, lr, e, rn(e)), ln(ur, t);
		}
	}
	function yr(e, t, n) {
		e === "focusin" ? (_r(), cr = t, lr = n, cr.attachEvent("onpropertychange", vr)) : e === "focusout" && _r();
	}
	function br(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return dr(lr);
	}
	function xr(e, t) {
		if (e === "click") return dr(t);
	}
	function Sr(e, t) {
		if (e === "input" || e === "change") return dr(t);
	}
	function Cr(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	}
	var wr = typeof Object.is == "function" ? Object.is : Cr;
	function Tr(e, t) {
		if (wr(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!Te.call(t, i) || !wr(e[i], t[i])) return !1;
		}
		return !0;
	}
	function Er(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function Dr(e, t) {
		var n = Er(e);
		e = 0;
		for (var r; n;) {
			if (n.nodeType === 3) {
				if (r = e + n.textContent.length, e <= t && r >= t) return {
					node: n,
					offset: t - e
				};
				e = r;
			}
			a: {
				for (; n;) {
					if (n.nextSibling) {
						n = n.nextSibling;
						break a;
					}
					n = n.parentNode;
				}
				n = void 0;
			}
			n = Er(n);
		}
	}
	function Or(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Or(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function kr(e) {
		e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
		for (var t = Rt(e.document); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = Rt(e.document);
		}
		return t;
	}
	function Ar(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	var jr = dn && "documentMode" in document && 11 >= document.documentMode, Mr = null, Nr = null, Pr = null, Fr = !1;
	function Ir(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		Fr || Mr == null || Mr !== Rt(r) || (r = Mr, "selectionStart" in r && Ar(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Pr && Tr(Pr, r) || (Pr = r, r = Ed(Nr, "onSelect"), 0 < r.length && (t = new Cn("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = Mr)));
	}
	function Lr(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var Rr = {
		animationend: Lr("Animation", "AnimationEnd"),
		animationiteration: Lr("Animation", "AnimationIteration"),
		animationstart: Lr("Animation", "AnimationStart"),
		transitionrun: Lr("Transition", "TransitionRun"),
		transitionstart: Lr("Transition", "TransitionStart"),
		transitioncancel: Lr("Transition", "TransitionCancel"),
		transitionend: Lr("Transition", "TransitionEnd")
	}, zr = {}, Br = {};
	dn && (Br = document.createElement("div").style, "AnimationEvent" in window || (delete Rr.animationend.animation, delete Rr.animationiteration.animation, delete Rr.animationstart.animation), "TransitionEvent" in window || delete Rr.transitionend.transition);
	function Vr(e) {
		if (zr[e]) return zr[e];
		if (!Rr[e]) return e;
		var t = Rr[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in Br) return zr[e] = t[n];
		return e;
	}
	var Hr = Vr("animationend"), Ur = Vr("animationiteration"), Wr = Vr("animationstart"), Gr = Vr("transitionrun"), Kr = Vr("transitionstart"), qr = Vr("transitioncancel"), Jr = Vr("transitionend"), Yr = /* @__PURE__ */ new Map(), Xr = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	Xr.push("scrollEnd");
	function Zr(e, t) {
		Yr.set(e, t), wt(t, [e]);
	}
	var Qr = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, $r = [], ei = 0, ti = 0;
	function ni() {
		for (var e = ei, t = ti = ei = 0; t < e;) {
			var n = $r[t];
			$r[t++] = null;
			var r = $r[t];
			$r[t++] = null;
			var i = $r[t];
			$r[t++] = null;
			var a = $r[t];
			if ($r[t++] = null, r !== null && i !== null) {
				var o = r.pending;
				o === null ? i.next = i : (i.next = o.next, o.next = i), r.pending = i;
			}
			a !== 0 && oi(n, i, a);
		}
	}
	function ri(e, t, n, r) {
		$r[ei++] = e, $r[ei++] = t, $r[ei++] = n, $r[ei++] = r, ti |= r, e.lanes |= r, e = e.alternate, e !== null && (e.lanes |= r);
	}
	function ii(e, t, n, r) {
		return ri(e, t, n, r), si(e);
	}
	function ai(e, t) {
		return ri(e, null, null, t), si(e);
	}
	function oi(e, t, n) {
		e.lanes |= n;
		var r = e.alternate;
		r !== null && (r.lanes |= n);
		for (var i = !1, a = e.return; a !== null;) a.childLanes |= n, r = a.alternate, r !== null && (r.childLanes |= n), a.tag === 22 && (e = a.stateNode, e === null || e._visibility & 1 || (i = !0)), e = a, a = a.return;
		return e.tag === 3 ? (a = e.stateNode, i && t !== null && (i = 31 - Be(n), e = a.hiddenUpdates, r = e[i], r === null ? e[i] = [t] : r.push(t), t.lane = n | 536870912), a) : null;
	}
	function si(e) {
		if (50 < du) throw du = 0, fu = null, Error(i(185));
		for (var t = e.return; t !== null;) e = t, t = e.return;
		return e.tag === 3 ? e.stateNode : null;
	}
	var ci = {};
	function li(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function ui(e, t, n, r) {
		return new li(e, t, n, r);
	}
	function di(e) {
		return e = e.prototype, !(!e || !e.isReactComponent);
	}
	function fi(e, t) {
		var n = e.alternate;
		return n === null ? (n = ui(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 65011712, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n.refCleanup = e.refCleanup, n;
	}
	function pi(e, t) {
		e.flags &= 65011714;
		var n = e.alternate;
		return n === null ? (e.childLanes = 0, e.lanes = t, e.child = null, e.subtreeFlags = 0, e.memoizedProps = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.stateNode = null) : (e.childLanes = n.childLanes, e.lanes = n.lanes, e.child = n.child, e.subtreeFlags = 0, e.deletions = null, e.memoizedProps = n.memoizedProps, e.memoizedState = n.memoizedState, e.updateQueue = n.updateQueue, e.type = n.type, t = n.dependencies, e.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}), e;
	}
	function mi(e, t, n, r, a, o) {
		var s = 0;
		if (r = e, typeof e == "function") di(e) && (s = 1);
		else if (typeof e == "string") s = Uf(e, n, j.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
		else a: switch (e) {
			case ne: return e = ui(31, n, t, a), e.elementType = ne, e.lanes = o, e;
			case y: return hi(n.children, a, o, t);
			case b:
				s = 8, a |= 24;
				break;
			case x: return e = ui(12, n, t, a | 2), e.elementType = x, e.lanes = o, e;
			case ee: return e = ui(13, n, t, a), e.elementType = ee, e.lanes = o, e;
			case te: return e = ui(19, n, t, a), e.elementType = te, e.lanes = o, e;
			default:
				if (typeof e == "object" && e) switch (e.$$typeof) {
					case C:
						s = 10;
						break a;
					case S:
						s = 9;
						break a;
					case w:
						s = 11;
						break a;
					case T:
						s = 14;
						break a;
					case E:
						s = 16, r = null;
						break a;
				}
				s = 29, n = Error(i(130, e === null ? "null" : typeof e, "")), r = null;
		}
		return t = ui(s, n, t, a), t.elementType = e, t.type = r, t.lanes = o, t;
	}
	function hi(e, t, n, r) {
		return e = ui(7, e, r, t), e.lanes = n, e;
	}
	function gi(e, t, n) {
		return e = ui(6, e, null, t), e.lanes = n, e;
	}
	function _i(e) {
		var t = ui(18, null, null, 0);
		return t.stateNode = e, t;
	}
	function vi(e, t, n) {
		return t = ui(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	var yi = /* @__PURE__ */ new WeakMap();
	function bi(e, t) {
		if (typeof e == "object" && e) {
			var n = yi.get(e);
			return n === void 0 ? (t = {
				value: e,
				source: t,
				stack: we(t)
			}, yi.set(e, t), t) : n;
		}
		return {
			value: e,
			source: t,
			stack: we(t)
		};
	}
	var xi = [], Si = 0, Ci = null, wi = 0, Ti = [], Ei = 0, Di = null, Oi = 1, ki = "";
	function Ai(e, t) {
		xi[Si++] = wi, xi[Si++] = Ci, Ci = e, wi = t;
	}
	function ji(e, t, n) {
		Ti[Ei++] = Oi, Ti[Ei++] = ki, Ti[Ei++] = Di, Di = e;
		var r = Oi;
		e = ki;
		var i = 32 - Be(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - Be(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, Oi = 1 << 32 - Be(t) + i | n << i | r, ki = a + e;
		} else Oi = 1 << a | n << i | r, ki = e;
	}
	function Mi(e) {
		e.return !== null && (Ai(e, 1), ji(e, 1, 0));
	}
	function Ni(e) {
		for (; e === Ci;) Ci = xi[--Si], xi[Si] = null, wi = xi[--Si], xi[Si] = null;
		for (; e === Di;) Di = Ti[--Ei], Ti[Ei] = null, ki = Ti[--Ei], Ti[Ei] = null, Oi = Ti[--Ei], Ti[Ei] = null;
	}
	function Pi(e, t) {
		Ti[Ei++] = Oi, Ti[Ei++] = ki, Ti[Ei++] = Di, Oi = t.id, ki = t.overflow, Di = e;
	}
	var Fi = null, L = null, R = !1, z = null, Ii = !1, Li = Error(i(519));
	function Ri(e) {
		throw Wi(bi(Error(i(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), e)), Li;
	}
	function zi(e) {
		var t = e.stateNode, n = e.type, r = e.memoizedProps;
		switch (t[I] = e, t[lt] = r, n) {
			case "dialog":
				Q("cancel", t), Q("close", t);
				break;
			case "iframe":
			case "object":
			case "embed":
				Q("load", t);
				break;
			case "video":
			case "audio":
				for (n = 0; n < _d.length; n++) Q(_d[n], t);
				break;
			case "source":
				Q("error", t);
				break;
			case "img":
			case "image":
			case "link":
				Q("error", t), Q("load", t);
				break;
			case "details":
				Q("toggle", t);
				break;
			case "input":
				Q("invalid", t), Ht(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
				break;
			case "select":
				Q("invalid", t);
				break;
			case "textarea": Q("invalid", t), Kt(t, r.value, r.defaultValue, r.children);
		}
		n = r.children, typeof n != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || !0 === r.suppressHydrationWarning || Md(t.textContent, n) ? (r.popover != null && (Q("beforetoggle", t), Q("toggle", t)), r.onScroll != null && Q("scroll", t), r.onScrollEnd != null && Q("scrollend", t), r.onClick != null && (t.onclick = tn), t = !0) : t = !1, t || Ri(e, !0);
	}
	function Bi(e) {
		for (Fi = e.return; Fi;) switch (Fi.tag) {
			case 5:
			case 31:
			case 13:
				Ii = !1;
				return;
			case 27:
			case 3:
				Ii = !0;
				return;
			default: Fi = Fi.return;
		}
	}
	function Vi(e) {
		if (e !== Fi) return !1;
		if (!R) return Bi(e), R = !0, !1;
		var t = e.tag, n;
		if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type, n = n === "form" || n === "button" || Ud(e.type, e.memoizedProps)), n = !n), n && L && Ri(e), Bi(e), t === 13) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			L = uf(e);
		} else if (t === 31) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			L = uf(e);
		} else t === 27 ? (t = L, Zd(e.type) ? (e = lf, lf = null, L = e) : L = t) : L = Fi ? cf(e.stateNode.nextSibling) : null;
		return !0;
	}
	function Hi() {
		L = Fi = null, R = !1;
	}
	function Ui() {
		var e = z;
		return e !== null && (Zl === null ? Zl = e : Zl.push.apply(Zl, e), z = null), e;
	}
	function Wi(e) {
		z === null ? z = [e] : z.push(e);
	}
	var Gi = de(null), Ki = null, qi = null;
	function Ji(e, t, n) {
		A(Gi, t._currentValue), t._currentValue = n;
	}
	function B(e) {
		e._currentValue = Gi.current, fe(Gi);
	}
	function Yi(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function Xi(e, t, n, r) {
		var a = e.child;
		for (a !== null && (a.return = e); a !== null;) {
			var o = a.dependencies;
			if (o !== null) {
				var s = a.child;
				o = o.firstContext;
				a: for (; o !== null;) {
					var c = o;
					o = a;
					for (var l = 0; l < t.length; l++) if (c.context === t[l]) {
						o.lanes |= n, c = o.alternate, c !== null && (c.lanes |= n), Yi(o.return, n, e), r || (s = null);
						break a;
					}
					o = c.next;
				}
			} else if (a.tag === 18) {
				if (s = a.return, s === null) throw Error(i(341));
				s.lanes |= n, o = s.alternate, o !== null && (o.lanes |= n), Yi(s, n, e), s = null;
			} else s = a.child;
			if (s !== null) s.return = a;
			else for (s = a; s !== null;) {
				if (s === e) {
					s = null;
					break;
				}
				if (a = s.sibling, a !== null) {
					a.return = s.return, s = a;
					break;
				}
				s = s.return;
			}
			a = s;
		}
	}
	function Zi(e, t, n, r) {
		e = null;
		for (var a = t, o = !1; a !== null;) {
			if (!o) {
				if (a.flags & 524288) o = !0;
				else if (a.flags & 262144) break;
			}
			if (a.tag === 10) {
				var s = a.alternate;
				if (s === null) throw Error(i(387));
				if (s = s.memoizedProps, s !== null) {
					var c = a.type;
					wr(a.pendingProps.value, s.value) || (e === null ? e = [c] : e.push(c));
				}
			} else if (a === he.current) {
				if (s = a.alternate, s === null) throw Error(i(387));
				s.memoizedState.memoizedState !== a.memoizedState.memoizedState && (e === null ? e = [Qf] : e.push(Qf));
			}
			a = a.return;
		}
		e !== null && Xi(t, e, n, r), t.flags |= 262144;
	}
	function Qi(e) {
		for (e = e.firstContext; e !== null;) {
			if (!wr(e.context._currentValue, e.memoizedValue)) return !0;
			e = e.next;
		}
		return !1;
	}
	function $i(e) {
		Ki = e, qi = null, e = e.dependencies, e !== null && (e.firstContext = null);
	}
	function ea(e) {
		return na(Ki, e);
	}
	function ta(e, t) {
		return Ki === null && $i(e), na(e, t);
	}
	function na(e, t) {
		var n = t._currentValue;
		if (t = {
			context: t,
			memoizedValue: n,
			next: null
		}, qi === null) {
			if (e === null) throw Error(i(308));
			qi = t, e.dependencies = {
				lanes: 0,
				firstContext: t
			}, e.flags |= 524288;
		} else qi = qi.next = t;
		return n;
	}
	var ra = typeof AbortController < "u" ? AbortController : function() {
		var e = [], t = this.signal = {
			aborted: !1,
			addEventListener: function(t, n) {
				e.push(n);
			}
		};
		this.abort = function() {
			t.aborted = !0, e.forEach(function(e) {
				return e();
			});
		};
	}, ia = t.unstable_scheduleCallback, aa = t.unstable_NormalPriority, oa = {
		$$typeof: C,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function sa() {
		return {
			controller: new ra(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function ca(e) {
		e.refCount--, e.refCount === 0 && ia(aa, function() {
			e.controller.abort();
		});
	}
	var la = null, ua = 0, da = 0, fa = null;
	function pa(e, t) {
		if (la === null) {
			var n = la = [];
			ua = 0, da = dd(), fa = {
				status: "pending",
				value: void 0,
				then: function(e) {
					n.push(e);
				}
			};
		}
		return ua++, t.then(ma, ma), t;
	}
	function ma() {
		if (--ua === 0 && la !== null) {
			fa !== null && (fa.status = "fulfilled");
			var e = la;
			la = null, da = 0, fa = null;
			for (var t = 0; t < e.length; t++) (0, e[t])();
		}
	}
	function ha(e, t) {
		var n = [], r = {
			status: "pending",
			value: null,
			reason: null,
			then: function(e) {
				n.push(e);
			}
		};
		return e.then(function() {
			r.status = "fulfilled", r.value = t;
			for (var e = 0; e < n.length; e++) (0, n[e])(t);
		}, function(e) {
			for (r.status = "rejected", r.reason = e, e = 0; e < n.length; e++) (0, n[e])(void 0);
		}), r;
	}
	var ga = O.S;
	O.S = function(e, t) {
		eu = F(), typeof t == "object" && t && typeof t.then == "function" && pa(e, t), ga !== null && ga(e, t);
	};
	var _a = de(null);
	function va() {
		var e = _a.current;
		return e === null ? q.pooledCache : e;
	}
	function ya(e, t) {
		t === null ? A(_a, _a.current) : A(_a, t.pool);
	}
	function ba() {
		var e = va();
		return e === null ? null : {
			parent: oa._currentValue,
			pool: e
		};
	}
	var xa = Error(i(460)), Sa = Error(i(474)), Ca = Error(i(542)), wa = { then: function() {} };
	function Ta(e) {
		return e = e.status, e === "fulfilled" || e === "rejected";
	}
	function Ea(e, t, n) {
		switch (n = e[n], n === void 0 ? e.push(t) : n !== t && (t.then(tn, tn), t = n), t.status) {
			case "fulfilled": return t.value;
			case "rejected": throw e = t.reason, Aa(e), e;
			default:
				if (typeof t.status == "string") t.then(tn, tn);
				else {
					if (e = q, e !== null && 100 < e.shellSuspendCounter) throw Error(i(482));
					e = t, e.status = "pending", e.then(function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "fulfilled", n.value = e;
						}
					}, function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "rejected", n.reason = e;
						}
					});
				}
				switch (t.status) {
					case "fulfilled": return t.value;
					case "rejected": throw e = t.reason, Aa(e), e;
				}
				throw Oa = t, xa;
		}
	}
	function Da(e) {
		try {
			var t = e._init;
			return t(e._payload);
		} catch (e) {
			throw typeof e == "object" && e && typeof e.then == "function" ? (Oa = e, xa) : e;
		}
	}
	var Oa = null;
	function ka() {
		if (Oa === null) throw Error(i(459));
		var e = Oa;
		return Oa = null, e;
	}
	function Aa(e) {
		if (e === xa || e === Ca) throw Error(i(483));
	}
	var ja = null, Ma = 0;
	function Na(e) {
		var t = Ma;
		return Ma += 1, ja === null && (ja = []), Ea(ja, e, t);
	}
	function Pa(e, t) {
		t = t.props.ref, e.ref = t === void 0 ? null : t;
	}
	function Fa(e, t) {
		throw t.$$typeof === g ? Error(i(525)) : (e = Object.prototype.toString.call(t), Error(i(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)));
	}
	function Ia(e) {
		function t(t, n) {
			if (e) {
				var r = t.deletions;
				r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n);
			}
		}
		function n(n, r) {
			if (!e) return null;
			for (; r !== null;) t(n, r), r = r.sibling;
			return null;
		}
		function r(e) {
			for (var t = /* @__PURE__ */ new Map(); e !== null;) e.key === null ? t.set(e.index, e) : t.set(e.key, e), e = e.sibling;
			return t;
		}
		function a(e, t) {
			return e = fi(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 67108866, n) : (r = r.index, r < n ? (t.flags |= 67108866, n) : r)) : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 67108866), t;
		}
		function c(e, t, n, r) {
			return t === null || t.tag !== 6 ? (t = gi(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function l(e, t, n, r) {
			var i = n.type;
			return i === y ? d(e, t, n.props.children, r, n.key) : t !== null && (t.elementType === i || typeof i == "object" && i && i.$$typeof === E && Da(i) === t.type) ? (t = a(t, n.props), Pa(t, n), t.return = e, t) : (t = mi(n.type, n.key, n.props, null, e.mode, r), Pa(t, n), t.return = e, t);
		}
		function u(e, t, n, r) {
			return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = vi(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t);
		}
		function d(e, t, n, r, i) {
			return t === null || t.tag !== 7 ? (t = hi(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number" || typeof t == "bigint") return t = gi("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case _: return n = mi(t.type, t.key, t.props, null, e.mode, n), Pa(n, t), n.return = e, n;
					case v: return t = vi(t, e.mode, n), t.return = e, t;
					case E: return t = Da(t), f(e, t, n);
				}
				if (se(t) || ae(t)) return t = hi(t, e.mode, n, null), t.return = e, t;
				if (typeof t.then == "function") return f(e, Na(t), n);
				if (t.$$typeof === C) return f(e, ta(e, t), n);
				Fa(e, t);
			}
			return null;
		}
		function p(e, t, n, r) {
			var i = t === null ? null : t.key;
			if (typeof n == "string" && n !== "" || typeof n == "number" || typeof n == "bigint") return i === null ? c(e, t, "" + n, r) : null;
			if (typeof n == "object" && n) {
				switch (n.$$typeof) {
					case _: return n.key === i ? l(e, t, n, r) : null;
					case v: return n.key === i ? u(e, t, n, r) : null;
					case E: return n = Da(n), p(e, t, n, r);
				}
				if (se(n) || ae(n)) return i === null ? d(e, t, n, r, null) : null;
				if (typeof n.then == "function") return p(e, t, Na(n), r);
				if (n.$$typeof === C) return p(e, t, ta(e, n), r);
				Fa(e, n);
			}
			return null;
		}
		function m(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case _: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case v: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case E: return r = Da(r), m(e, t, n, r, i);
				}
				if (se(r) || ae(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				if (typeof r.then == "function") return m(e, t, n, Na(r), i);
				if (r.$$typeof === C) return m(e, t, n, ta(t, r), i);
				Fa(t, r);
			}
			return null;
		}
		function h(i, a, s, c) {
			for (var l = null, u = null, d = a, h = a = 0, g = null; d !== null && h < s.length; h++) {
				d.index > h ? (g = d, d = null) : g = d.sibling;
				var _ = p(i, d, s[h], c);
				if (_ === null) {
					d === null && (d = g);
					break;
				}
				e && d && _.alternate === null && t(i, d), a = o(_, a, h), u === null ? l = _ : u.sibling = _, u = _, d = g;
			}
			if (h === s.length) return n(i, d), R && Ai(i, h), l;
			if (d === null) {
				for (; h < s.length; h++) d = f(i, s[h], c), d !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
				return R && Ai(i, h), l;
			}
			for (d = r(d); h < s.length; h++) g = m(d, i, h, s[h], c), g !== null && (e && g.alternate !== null && d.delete(g.key === null ? h : g.key), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
			return e && d.forEach(function(e) {
				return t(i, e);
			}), R && Ai(i, h), l;
		}
		function g(a, s, c, l) {
			if (c == null) throw Error(i(151));
			for (var u = null, d = null, h = s, g = s = 0, _ = null, v = c.next(); h !== null && !v.done; g++, v = c.next()) {
				h.index > g ? (_ = h, h = null) : _ = h.sibling;
				var y = p(a, h, v.value, l);
				if (y === null) {
					h === null && (h = _);
					break;
				}
				e && h && y.alternate === null && t(a, h), s = o(y, s, g), d === null ? u = y : d.sibling = y, d = y, h = _;
			}
			if (v.done) return n(a, h), R && Ai(a, g), u;
			if (h === null) {
				for (; !v.done; g++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
				return R && Ai(a, g), u;
			}
			for (h = r(h); !v.done; g++, v = c.next()) v = m(h, a, g, v.value, l), v !== null && (e && v.alternate !== null && h.delete(v.key === null ? g : v.key), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
			return e && h.forEach(function(e) {
				return t(a, e);
			}), R && Ai(a, g), u;
		}
		function b(e, r, o, c) {
			if (typeof o == "object" && o && o.type === y && o.key === null && (o = o.props.children), typeof o == "object" && o) {
				switch (o.$$typeof) {
					case _:
						a: {
							for (var l = o.key; r !== null;) {
								if (r.key === l) {
									if (l = o.type, l === y) {
										if (r.tag === 7) {
											n(e, r.sibling), c = a(r, o.props.children), c.return = e, e = c;
											break a;
										}
									} else if (r.elementType === l || typeof l == "object" && l && l.$$typeof === E && Da(l) === r.type) {
										n(e, r.sibling), c = a(r, o.props), Pa(c, o), c.return = e, e = c;
										break a;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							o.type === y ? (c = hi(o.props.children, e.mode, c, o.key), c.return = e, e = c) : (c = mi(o.type, o.key, o.props, null, e.mode, c), Pa(c, o), c.return = e, e = c);
						}
						return s(e);
					case v:
						a: {
							for (l = o.key; r !== null;) {
								if (r.key === l) {
									if (r.tag === 4 && r.stateNode.containerInfo === o.containerInfo && r.stateNode.implementation === o.implementation) {
										n(e, r.sibling), c = a(r, o.children || []), c.return = e, e = c;
										break a;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							c = vi(o, e.mode, c), c.return = e, e = c;
						}
						return s(e);
					case E: return o = Da(o), b(e, r, o, c);
				}
				if (se(o)) return h(e, r, o, c);
				if (ae(o)) {
					if (l = ae(o), typeof l != "function") throw Error(i(150));
					return o = l.call(o), g(e, r, o, c);
				}
				if (typeof o.then == "function") return b(e, r, Na(o), c);
				if (o.$$typeof === C) return b(e, r, ta(e, o), c);
				Fa(e, o);
			}
			return typeof o == "string" && o !== "" || typeof o == "number" || typeof o == "bigint" ? (o = "" + o, r !== null && r.tag === 6 ? (n(e, r.sibling), c = a(r, o), c.return = e, e = c) : (n(e, r), c = gi(o, e.mode, c), c.return = e, e = c), s(e)) : n(e, r);
		}
		return function(e, t, n, r) {
			try {
				Ma = 0;
				var i = b(e, t, n, r);
				return ja = null, i;
			} catch (t) {
				if (t === xa || t === Ca) throw t;
				var a = ui(29, t, null, e.mode);
				return a.lanes = r, a.return = e, a;
			}
		};
	}
	var La = Ia(!0), Ra = Ia(!1), za = !1;
	function Ba(e) {
		e.updateQueue = {
			baseState: e.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function Va(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			callbacks: null
		});
	}
	function Ha(e) {
		return {
			lane: e,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function Ua(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, K & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, t = si(e), oi(e, null, n), t;
		}
		return ri(e, r, t, n), si(e);
	}
	function Wa(e, t, n) {
		if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194048)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, nt(e, n);
		}
	}
	function Ga(e, t) {
		var n = e.updateQueue, r = e.alternate;
		if (r !== null && (r = r.updateQueue, n === r)) {
			var i = null, a = null;
			if (n = n.firstBaseUpdate, n !== null) {
				do {
					var o = {
						lane: n.lane,
						tag: n.tag,
						payload: n.payload,
						callback: null,
						next: null
					};
					a === null ? i = a = o : a = a.next = o, n = n.next;
				} while (n !== null);
				a === null ? i = a = t : a = a.next = t;
			} else i = a = t;
			n = {
				baseState: r.baseState,
				firstBaseUpdate: i,
				lastBaseUpdate: a,
				shared: r.shared,
				callbacks: r.callbacks
			}, e.updateQueue = n;
		} else e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
	}
	var Ka = !1;
	function qa() {
		if (Ka) {
			var e = fa;
			if (e !== null) throw e;
		}
	}
	function Ja(e, t, n, r) {
		Ka = !1;
		var i = e.updateQueue;
		za = !1;
		var a = i.firstBaseUpdate, o = i.lastBaseUpdate, s = i.shared.pending;
		if (s !== null) {
			i.shared.pending = null;
			var c = s, l = c.next;
			c.next = null, o === null ? a = l : o.next = l, o = c;
			var u = e.alternate;
			u !== null && (u = u.updateQueue, s = u.lastBaseUpdate, s !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c));
		}
		if (a !== null) {
			var d = i.baseState;
			o = 0, u = l = c = null, s = a;
			do {
				var f = s.lane & -536870913, p = f !== s.lane;
				if (p ? (Y & f) === f : (r & f) === f) {
					f !== 0 && f === da && (Ka = !0), u !== null && (u = u.next = {
						lane: 0,
						tag: s.tag,
						payload: s.payload,
						callback: null,
						next: null
					});
					a: {
						var m = e, g = s;
						f = t;
						var _ = n;
						switch (g.tag) {
							case 1:
								if (m = g.payload, typeof m == "function") {
									d = m.call(_, d, f);
									break a;
								}
								d = m;
								break a;
							case 3: m.flags = m.flags & -65537 | 128;
							case 0:
								if (m = g.payload, f = typeof m == "function" ? m.call(_, d, f) : m, f == null) break a;
								d = h({}, d, f);
								break a;
							case 2: za = !0;
						}
					}
					f = s.callback, f !== null && (e.flags |= 64, p && (e.flags |= 8192), p = i.callbacks, p === null ? i.callbacks = [f] : p.push(f));
				} else p = {
					lane: f,
					tag: s.tag,
					payload: s.payload,
					callback: s.callback,
					next: null
				}, u === null ? (l = u = p, c = d) : u = u.next = p, o |= f;
				if (s = s.next, s === null) {
					if (s = i.shared.pending, s === null) break;
					p = s, s = p.next, p.next = null, i.lastBaseUpdate = p, i.shared.pending = null;
				}
			} while (1);
			u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, a === null && (i.shared.lanes = 0), Gl |= o, e.lanes = o, e.memoizedState = d;
		}
	}
	function Ya(e, t) {
		if (typeof e != "function") throw Error(i(191, e));
		e.call(t);
	}
	function Xa(e, t) {
		var n = e.callbacks;
		if (n !== null) for (e.callbacks = null, e = 0; e < n.length; e++) Ya(n[e], t);
	}
	var Za = de(null), Qa = de(0);
	function $a(e, t) {
		e = Ul, A(Qa, e), A(Za, t), Ul = e | t.baseLanes;
	}
	function eo() {
		A(Qa, Ul), A(Za, Za.current);
	}
	function to() {
		Ul = Qa.current, fe(Za), fe(Qa);
	}
	var no = de(null), ro = null;
	function io(e) {
		var t = e.alternate;
		A(lo, lo.current & 1), A(no, e), ro === null && (t === null || Za.current !== null || t.memoizedState !== null) && (ro = e);
	}
	function ao(e) {
		A(lo, lo.current), A(no, e), ro === null && (ro = e);
	}
	function oo(e) {
		e.tag === 22 ? (A(lo, lo.current), A(no, e), ro === null && (ro = e)) : so(e);
	}
	function so() {
		A(lo, lo.current), A(no, no.current);
	}
	function co(e) {
		fe(no), ro === e && (ro = null), fe(lo);
	}
	var lo = de(0);
	function uo(e) {
		for (var t = e; t !== null;) {
			if (t.tag === 13) {
				var n = t.memoizedState;
				if (n !== null && (n = n.dehydrated, n === null || af(n) || of(n))) return t;
			} else if (t.tag === 19 && (t.memoizedProps.revealOrder === "forwards" || t.memoizedProps.revealOrder === "backwards" || t.memoizedProps.revealOrder === "unstable_legacy-backwards" || t.memoizedProps.revealOrder === "together")) {
				if (t.flags & 128) return t;
			} else if (t.child !== null) {
				t.child.return = t, t = t.child;
				continue;
			}
			if (t === e) break;
			for (; t.sibling === null;) {
				if (t.return === null || t.return === e) return null;
				t = t.return;
			}
			t.sibling.return = t.return, t = t.sibling;
		}
		return null;
	}
	var fo = 0, V = null, H = null, po = null, mo = !1, ho = !1, go = !1, _o = 0, vo = 0, yo = null, bo = 0;
	function xo() {
		throw Error(i(321));
	}
	function So(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!wr(e[n], t[n])) return !1;
		return !0;
	}
	function Co(e, t, n, r, i, a) {
		return fo = a, V = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, O.H = e === null || e.memoizedState === null ? zs : Bs, go = !1, a = n(r, i), go = !1, ho && (a = To(t, n, r, i)), wo(e), a;
	}
	function wo(e) {
		O.H = Rs;
		var t = H !== null && H.next !== null;
		if (fo = 0, po = H = V = null, mo = !1, vo = 0, yo = null, t) throw Error(i(300));
		e === null || rc || (e = e.dependencies, e !== null && Qi(e) && (rc = !0));
	}
	function To(e, t, n, r) {
		V = e;
		var a = 0;
		do {
			if (ho && (yo = null), vo = 0, ho = !1, 25 <= a) throw Error(i(301));
			if (a += 1, po = H = null, e.updateQueue != null) {
				var o = e.updateQueue;
				o.lastEffect = null, o.events = null, o.stores = null, o.memoCache != null && (o.memoCache.index = 0);
			}
			O.H = Vs, o = t(n, r);
		} while (ho);
		return o;
	}
	function Eo() {
		var e = O.H, t = e.useState()[0];
		return t = typeof t.then == "function" ? No(t) : t, e = e.useState()[0], (H === null ? null : H.memoizedState) !== e && (V.flags |= 1024), t;
	}
	function Do() {
		var e = _o !== 0;
		return _o = 0, e;
	}
	function Oo(e, t, n) {
		t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~n;
	}
	function ko(e) {
		if (mo) {
			for (e = e.memoizedState; e !== null;) {
				var t = e.queue;
				t !== null && (t.pending = null), e = e.next;
			}
			mo = !1;
		}
		fo = 0, po = H = V = null, ho = !1, vo = _o = 0, yo = null;
	}
	function Ao() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return po === null ? V.memoizedState = po = e : po = po.next = e, po;
	}
	function jo() {
		if (H === null) {
			var e = V.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = H.next;
		var t = po === null ? V.memoizedState : po.next;
		if (t !== null) po = t, H = e;
		else {
			if (e === null) throw V.alternate === null ? Error(i(467)) : Error(i(310));
			H = e, e = {
				memoizedState: H.memoizedState,
				baseState: H.baseState,
				baseQueue: H.baseQueue,
				queue: H.queue,
				next: null
			}, po === null ? V.memoizedState = po = e : po = po.next = e;
		}
		return po;
	}
	function Mo() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function No(e) {
		var t = vo;
		return vo += 1, yo === null && (yo = []), e = Ea(yo, e, t), t = V, (po === null ? t.memoizedState : po.next) === null && (t = t.alternate, O.H = t === null || t.memoizedState === null ? zs : Bs), e;
	}
	function Po(e) {
		if (typeof e == "object" && e) {
			if (typeof e.then == "function") return No(e);
			if (e.$$typeof === C) return ea(e);
		}
		throw Error(i(438, String(e)));
	}
	function Fo(e) {
		var t = null, n = V.updateQueue;
		if (n !== null && (t = n.memoCache), t == null) {
			var r = V.alternate;
			r !== null && (r = r.updateQueue, r !== null && (r = r.memoCache, r != null && (t = {
				data: r.data.map(function(e) {
					return e.slice();
				}),
				index: 0
			})));
		}
		if (t ??= {
			data: [],
			index: 0
		}, n === null && (n = Mo(), V.updateQueue = n), n.memoCache = t, n = t.data[t.index], n === void 0) for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = re;
		return t.index++, n;
	}
	function Io(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function Lo(e) {
		return Ro(jo(), H, e);
	}
	function Ro(e, t, n) {
		var r = e.queue;
		if (r === null) throw Error(i(311));
		r.lastRenderedReducer = n;
		var a = e.baseQueue, o = r.pending;
		if (o !== null) {
			if (a !== null) {
				var s = a.next;
				a.next = o.next, o.next = s;
			}
			t.baseQueue = a = o, r.pending = null;
		}
		if (o = e.baseState, a === null) e.memoizedState = o;
		else {
			t = a.next;
			var c = s = null, l = null, u = t, d = !1;
			do {
				var f = u.lane & -536870913;
				if (f === u.lane ? (fo & f) === f : (Y & f) === f) {
					var p = u.revertLane;
					if (p === 0) l !== null && (l = l.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}), f === da && (d = !0);
					else if ((fo & p) === p) {
						u = u.next, p === da && (d = !0);
						continue;
					} else f = {
						lane: 0,
						revertLane: u.revertLane,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}, l === null ? (c = l = f, s = o) : l = l.next = f, V.lanes |= p, Gl |= p;
					f = u.action, go && n(o, f), o = u.hasEagerState ? u.eagerState : n(o, f);
				} else p = {
					lane: f,
					revertLane: u.revertLane,
					gesture: u.gesture,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}, l === null ? (c = l = p, s = o) : l = l.next = p, V.lanes |= f, Gl |= f;
				u = u.next;
			} while (u !== null && u !== t);
			if (l === null ? s = o : l.next = c, !wr(o, e.memoizedState) && (rc = !0, d && (n = fa, n !== null))) throw n;
			e.memoizedState = o, e.baseState = s, e.baseQueue = l, r.lastRenderedState = o;
		}
		return a === null && (r.lanes = 0), [e.memoizedState, r.dispatch];
	}
	function zo(e) {
		var t = jo(), n = t.queue;
		if (n === null) throw Error(i(311));
		n.lastRenderedReducer = e;
		var r = n.dispatch, a = n.pending, o = t.memoizedState;
		if (a !== null) {
			n.pending = null;
			var s = a = a.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== a);
			wr(o, t.memoizedState) || (rc = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, r];
	}
	function Bo(e, t, n) {
		var r = V, a = jo(), o = R;
		if (o) {
			if (n === void 0) throw Error(i(407));
			n = n();
		} else n = t();
		var s = !wr((H || a).memoizedState, n);
		if (s && (a.memoizedState = n, rc = !0), a = a.queue, us(Uo.bind(null, r, a, e), [e]), a.getSnapshot !== t || s || po !== null && po.memoizedState.tag & 1) {
			if (r.flags |= 2048, U(9, { destroy: void 0 }, Ho.bind(null, r, a, n, t), null), q === null) throw Error(i(349));
			o || fo & 127 || Vo(r, t, n);
		}
		return n;
	}
	function Vo(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, t = V.updateQueue, t === null ? (t = Mo(), V.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
	}
	function Ho(e, t, n, r) {
		t.value = n, t.getSnapshot = r, Wo(t) && Go(e);
	}
	function Uo(e, t, n) {
		return n(function() {
			Wo(t) && Go(e);
		});
	}
	function Wo(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !wr(e, n);
		} catch {
			return !0;
		}
	}
	function Go(e) {
		var t = ai(e, 2);
		t !== null && hu(t, e, 2);
	}
	function Ko(e) {
		var t = Ao();
		if (typeof e == "function") {
			var n = e;
			if (e = n(), go) {
				ze(!0);
				try {
					n();
				} finally {
					ze(!1);
				}
			}
		}
		return t.memoizedState = t.baseState = e, t.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: Io,
			lastRenderedState: e
		}, t;
	}
	function qo(e, t, n, r) {
		return e.baseState = n, Ro(e, H, typeof r == "function" ? r : Io);
	}
	function Jo(e, t, n, r, a) {
		if (Fs(e)) throw Error(i(485));
		if (e = t.action, e !== null) {
			var o = {
				payload: a,
				action: e,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(e) {
					o.listeners.push(e);
				}
			};
			O.T === null ? o.isTransition = !1 : n(!0), r(o), n = t.pending, n === null ? (o.next = t.pending = o, Yo(t, o)) : (o.next = n.next, t.pending = n.next = o);
		}
	}
	function Yo(e, t) {
		var n = t.action, r = t.payload, i = e.state;
		if (t.isTransition) {
			var a = O.T, o = {};
			O.T = o;
			try {
				var s = n(i, r), c = O.S;
				c !== null && c(o, s), Xo(e, t, s);
			} catch (n) {
				Qo(e, t, n);
			} finally {
				a !== null && o.types !== null && (a.types = o.types), O.T = a;
			}
		} else try {
			a = n(i, r), Xo(e, t, a);
		} catch (n) {
			Qo(e, t, n);
		}
	}
	function Xo(e, t, n) {
		typeof n == "object" && n && typeof n.then == "function" ? n.then(function(n) {
			Zo(e, t, n);
		}, function(n) {
			return Qo(e, t, n);
		}) : Zo(e, t, n);
	}
	function Zo(e, t, n) {
		t.status = "fulfilled", t.value = n, $o(t), e.state = n, t = e.pending, t !== null && (n = t.next, n === t ? e.pending = null : (n = n.next, t.next = n, Yo(e, n)));
	}
	function Qo(e, t, n) {
		var r = e.pending;
		if (e.pending = null, r !== null) {
			r = r.next;
			do
				t.status = "rejected", t.reason = n, $o(t), t = t.next;
			while (t !== r);
		}
		e.action = null;
	}
	function $o(e) {
		e = e.listeners;
		for (var t = 0; t < e.length; t++) (0, e[t])();
	}
	function es(e, t) {
		return t;
	}
	function ts(e, t) {
		if (R) {
			var n = q.formState;
			if (n !== null) {
				a: {
					var r = V;
					if (R) {
						if (L) {
							b: {
								for (var i = L, a = Ii; i.nodeType !== 8;) if (!a || (i = cf(i.nextSibling), i === null)) {
									i = null;
									break b;
								}
								a = i.data, i = a === "F!" || a === "F" ? i : null;
							}
							if (i) {
								L = cf(i.nextSibling), r = i.data === "F!";
								break a;
							}
						}
						Ri(r);
					}
					r = !1;
				}
				r && (t = n[0]);
			}
		}
		return n = Ao(), n.memoizedState = n.baseState = t, r = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: es,
			lastRenderedState: t
		}, n.queue = r, n = Ms.bind(null, V, r), r.dispatch = n, r = Ko(!1), a = Ps.bind(null, V, !1, r.queue), r = Ao(), i = {
			state: t,
			dispatch: null,
			action: e,
			pending: null
		}, r.queue = i, n = Jo.bind(null, V, i, a, n), i.dispatch = n, r.memoizedState = e, [
			t,
			n,
			!1
		];
	}
	function ns(e) {
		return rs(jo(), H, e);
	}
	function rs(e, t, n) {
		if (t = Ro(e, t, es)[0], e = Lo(Io)[0], typeof t == "object" && t && typeof t.then == "function") try {
			var r = No(t);
		} catch (e) {
			throw e === xa ? Ca : e;
		}
		else r = t;
		t = jo();
		var i = t.queue, a = i.dispatch;
		return n !== t.memoizedState && (V.flags |= 2048, U(9, { destroy: void 0 }, is.bind(null, i, n), null)), [
			r,
			a,
			e
		];
	}
	function is(e, t) {
		e.action = t;
	}
	function as(e) {
		var t = jo(), n = H;
		if (n !== null) return rs(t, n, e);
		jo(), t = t.memoizedState, n = jo();
		var r = n.queue.dispatch;
		return n.memoizedState = e, [
			t,
			r,
			!1
		];
	}
	function U(e, t, n, r) {
		return e = {
			tag: e,
			create: n,
			deps: r,
			inst: t,
			next: null
		}, t = V.updateQueue, t === null && (t = Mo(), V.updateQueue = t), n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e), e;
	}
	function os() {
		return jo().memoizedState;
	}
	function ss(e, t, n, r) {
		var i = Ao();
		V.flags |= e, i.memoizedState = U(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r);
	}
	function cs(e, t, n, r) {
		var i = jo();
		r = r === void 0 ? null : r;
		var a = i.memoizedState.inst;
		H !== null && r !== null && So(r, H.memoizedState.deps) ? i.memoizedState = U(t, a, n, r) : (V.flags |= e, i.memoizedState = U(1 | t, a, n, r));
	}
	function ls(e, t) {
		ss(8390656, 8, e, t);
	}
	function us(e, t) {
		cs(2048, 8, e, t);
	}
	function ds(e) {
		V.flags |= 4;
		var t = V.updateQueue;
		if (t === null) t = Mo(), V.updateQueue = t, t.events = [e];
		else {
			var n = t.events;
			n === null ? t.events = [e] : n.push(e);
		}
	}
	function fs(e) {
		var t = jo().memoizedState;
		return ds({
			ref: t,
			nextImpl: e
		}), function() {
			if (K & 2) throw Error(i(440));
			return t.impl.apply(void 0, arguments);
		};
	}
	function ps(e, t) {
		return cs(4, 2, e, t);
	}
	function ms(e, t) {
		return cs(4, 4, e, t);
	}
	function hs(e, t) {
		if (typeof t == "function") {
			e = e();
			var n = t(e);
			return function() {
				typeof n == "function" ? n() : t(null);
			};
		}
		if (t != null) return e = e(), t.current = e, function() {
			t.current = null;
		};
	}
	function gs(e, t, n) {
		n = n == null ? null : n.concat([e]), cs(4, 4, hs.bind(null, t, e), n);
	}
	function _s() {}
	function vs(e, t) {
		var n = jo();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return t !== null && So(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function ys(e, t) {
		var n = jo();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		if (t !== null && So(t, r[1])) return r[0];
		if (r = e(), go) {
			ze(!0);
			try {
				e();
			} finally {
				ze(!1);
			}
		}
		return n.memoizedState = [r, t], r;
	}
	function bs(e, t, n) {
		return n === void 0 || fo & 1073741824 && !(Y & 261930) ? e.memoizedState = t : (e.memoizedState = n, e = mu(), V.lanes |= e, Gl |= e, n);
	}
	function xs(e, t, n, r) {
		return wr(n, t) ? n : Za.current === null ? !(fo & 42) || fo & 1073741824 && !(Y & 261930) ? (rc = !0, e.memoizedState = n) : (e = mu(), V.lanes |= e, Gl |= e, t) : (e = bs(e, n, r), wr(e, t) || (rc = !0), e);
	}
	function Ss(e, t, n, r, i) {
		var a = k.p;
		k.p = a !== 0 && 8 > a ? a : 8;
		var o = O.T, s = {};
		O.T = s, Ps(e, !1, t, n);
		try {
			var c = i(), l = O.S;
			l !== null && l(s, c), typeof c == "object" && c && typeof c.then == "function" ? Ns(e, t, ha(c, r), pu(e)) : Ns(e, t, r, pu(e));
		} catch (n) {
			Ns(e, t, {
				then: function() {},
				status: "rejected",
				reason: n
			}, pu());
		} finally {
			k.p = a, o !== null && s.types !== null && (o.types = s.types), O.T = o;
		}
	}
	function Cs() {}
	function ws(e, t, n, r) {
		if (e.tag !== 5) throw Error(i(476));
		var a = Ts(e).queue;
		Ss(e, a, t, ce, n === null ? Cs : function() {
			return Es(e), n(r);
		});
	}
	function Ts(e) {
		var t = e.memoizedState;
		if (t !== null) return t;
		t = {
			memoizedState: ce,
			baseState: ce,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: Io,
				lastRenderedState: ce
			},
			next: null
		};
		var n = {};
		return t.next = {
			memoizedState: n,
			baseState: n,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: Io,
				lastRenderedState: n
			},
			next: null
		}, e.memoizedState = t, e = e.alternate, e !== null && (e.memoizedState = t), t;
	}
	function Es(e) {
		var t = Ts(e);
		t.next === null && (t = e.alternate.memoizedState), Ns(e, t.next.queue, {}, pu());
	}
	function Ds() {
		return ea(Qf);
	}
	function Os() {
		return jo().memoizedState;
	}
	function ks() {
		return jo().memoizedState;
	}
	function As(e) {
		for (var t = e.return; t !== null;) {
			switch (t.tag) {
				case 24:
				case 3:
					var n = pu();
					e = Ha(n);
					var r = Ua(t, e, n);
					r !== null && (hu(r, t, n), Wa(r, t, n)), t = { cache: sa() }, e.payload = t;
					return;
			}
			t = t.return;
		}
	}
	function js(e, t, n) {
		var r = pu();
		n = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, Fs(e) ? Is(t, n) : (n = ii(e, t, n, r), n !== null && (hu(n, e, r), Ls(n, t, r)));
	}
	function Ms(e, t, n) {
		Ns(e, t, n, pu());
	}
	function Ns(e, t, n, r) {
		var i = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (Fs(e)) Is(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, wr(s, o)) return ri(e, t, i, 0), q === null && ni(), !1;
			} catch {}
			if (n = ii(e, t, i, r), n !== null) return hu(n, e, r), Ls(n, t, r), !0;
		}
		return !1;
	}
	function Ps(e, t, n, r) {
		if (r = {
			lane: 2,
			revertLane: dd(),
			gesture: null,
			action: r,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, Fs(e)) {
			if (t) throw Error(i(479));
		} else t = ii(e, n, r, 2), t !== null && hu(t, e, 2);
	}
	function Fs(e) {
		var t = e.alternate;
		return e === V || t !== null && t === V;
	}
	function Is(e, t) {
		ho = mo = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function Ls(e, t, n) {
		if (n & 4194048) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, nt(e, n);
		}
	}
	var Rs = {
		readContext: ea,
		use: Po,
		useCallback: xo,
		useContext: xo,
		useEffect: xo,
		useImperativeHandle: xo,
		useLayoutEffect: xo,
		useInsertionEffect: xo,
		useMemo: xo,
		useReducer: xo,
		useRef: xo,
		useState: xo,
		useDebugValue: xo,
		useDeferredValue: xo,
		useTransition: xo,
		useSyncExternalStore: xo,
		useId: xo,
		useHostTransitionStatus: xo,
		useFormState: xo,
		useActionState: xo,
		useOptimistic: xo,
		useMemoCache: xo,
		useCacheRefresh: xo
	};
	Rs.useEffectEvent = xo;
	var zs = {
		readContext: ea,
		use: Po,
		useCallback: function(e, t) {
			return Ao().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: ea,
		useEffect: ls,
		useImperativeHandle: function(e, t, n) {
			n = n == null ? null : n.concat([e]), ss(4194308, 4, hs.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return ss(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			ss(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = Ao();
			t = t === void 0 ? null : t;
			var r = e();
			if (go) {
				ze(!0);
				try {
					e();
				} finally {
					ze(!1);
				}
			}
			return n.memoizedState = [r, t], r;
		},
		useReducer: function(e, t, n) {
			var r = Ao();
			if (n !== void 0) {
				var i = n(t);
				if (go) {
					ze(!0);
					try {
						n(t);
					} finally {
						ze(!1);
					}
				}
			} else i = t;
			return r.memoizedState = r.baseState = i, e = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: i
			}, r.queue = e, e = e.dispatch = js.bind(null, V, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = Ao();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: function(e) {
			e = Ko(e);
			var t = e.queue, n = Ms.bind(null, V, t);
			return t.dispatch = n, [e.memoizedState, n];
		},
		useDebugValue: _s,
		useDeferredValue: function(e, t) {
			return bs(Ao(), e, t);
		},
		useTransition: function() {
			var e = Ko(!1);
			return e = Ss.bind(null, V, e.queue, !0, !1), Ao().memoizedState = e, [!1, e];
		},
		useSyncExternalStore: function(e, t, n) {
			var r = V, a = Ao();
			if (R) {
				if (n === void 0) throw Error(i(407));
				n = n();
			} else {
				if (n = t(), q === null) throw Error(i(349));
				Y & 127 || Vo(r, t, n);
			}
			a.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return a.queue = o, ls(Uo.bind(null, r, o, e), [e]), r.flags |= 2048, U(9, { destroy: void 0 }, Ho.bind(null, r, o, n, t), null), n;
		},
		useId: function() {
			var e = Ao(), t = q.identifierPrefix;
			if (R) {
				var n = ki, r = Oi;
				n = (r & ~(1 << 32 - Be(r) - 1)).toString(32) + n, t = "_" + t + "R_" + n, n = _o++, 0 < n && (t += "H" + n.toString(32)), t += "_";
			} else n = bo++, t = "_" + t + "r_" + n.toString(32) + "_";
			return e.memoizedState = t;
		},
		useHostTransitionStatus: Ds,
		useFormState: ts,
		useActionState: ts,
		useOptimistic: function(e) {
			var t = Ao();
			t.memoizedState = t.baseState = e;
			var n = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			return t.queue = n, t = Ps.bind(null, V, !0, n), n.dispatch = t, [e, t];
		},
		useMemoCache: Fo,
		useCacheRefresh: function() {
			return Ao().memoizedState = As.bind(null, V);
		},
		useEffectEvent: function(e) {
			var t = Ao(), n = { impl: e };
			return t.memoizedState = n, function() {
				if (K & 2) throw Error(i(440));
				return n.impl.apply(void 0, arguments);
			};
		}
	}, Bs = {
		readContext: ea,
		use: Po,
		useCallback: vs,
		useContext: ea,
		useEffect: us,
		useImperativeHandle: gs,
		useInsertionEffect: ps,
		useLayoutEffect: ms,
		useMemo: ys,
		useReducer: Lo,
		useRef: os,
		useState: function() {
			return Lo(Io);
		},
		useDebugValue: _s,
		useDeferredValue: function(e, t) {
			return xs(jo(), H.memoizedState, e, t);
		},
		useTransition: function() {
			var e = Lo(Io)[0], t = jo().memoizedState;
			return [typeof e == "boolean" ? e : No(e), t];
		},
		useSyncExternalStore: Bo,
		useId: Os,
		useHostTransitionStatus: Ds,
		useFormState: ns,
		useActionState: ns,
		useOptimistic: function(e, t) {
			return qo(jo(), H, e, t);
		},
		useMemoCache: Fo,
		useCacheRefresh: ks
	};
	Bs.useEffectEvent = fs;
	var Vs = {
		readContext: ea,
		use: Po,
		useCallback: vs,
		useContext: ea,
		useEffect: us,
		useImperativeHandle: gs,
		useInsertionEffect: ps,
		useLayoutEffect: ms,
		useMemo: ys,
		useReducer: zo,
		useRef: os,
		useState: function() {
			return zo(Io);
		},
		useDebugValue: _s,
		useDeferredValue: function(e, t) {
			var n = jo();
			return H === null ? bs(n, e, t) : xs(n, H.memoizedState, e, t);
		},
		useTransition: function() {
			var e = zo(Io)[0], t = jo().memoizedState;
			return [typeof e == "boolean" ? e : No(e), t];
		},
		useSyncExternalStore: Bo,
		useId: Os,
		useHostTransitionStatus: Ds,
		useFormState: as,
		useActionState: as,
		useOptimistic: function(e, t) {
			var n = jo();
			return H === null ? (n.baseState = e, [e, n.queue.dispatch]) : qo(n, H, e, t);
		},
		useMemoCache: Fo,
		useCacheRefresh: ks
	};
	Vs.useEffectEvent = fs;
	function Hs(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : h({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var Us = {
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = pu(), i = Ha(r);
			i.payload = t, n != null && (i.callback = n), t = Ua(e, i, r), t !== null && (hu(t, e, r), Wa(t, e, r));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = pu(), i = Ha(r);
			i.tag = 1, i.payload = t, n != null && (i.callback = n), t = Ua(e, i, r), t !== null && (hu(t, e, r), Wa(t, e, r));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = pu(), r = Ha(n);
			r.tag = 2, t != null && (r.callback = t), t = Ua(e, r, n), t !== null && (hu(t, e, n), Wa(t, e, n));
		}
	};
	function Ws(e, t, n, r, i, a, o) {
		return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Tr(n, r) || !Tr(i, a) : !0;
	}
	function Gs(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && Us.enqueueReplaceState(t, t.state, null);
	}
	function Ks(e, t) {
		var n = t;
		if ("ref" in t) for (var r in n = {}, t) r !== "ref" && (n[r] = t[r]);
		if (e = e.defaultProps) for (var i in n === t && (n = h({}, n)), e) n[i] === void 0 && (n[i] = e[i]);
		return n;
	}
	function qs(e) {
		Qr(e);
	}
	function Js(e) {
		console.error(e);
	}
	function Ys(e) {
		Qr(e);
	}
	function Xs(e, t) {
		try {
			var n = e.onUncaughtError;
			n(t.value, { componentStack: t.stack });
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Zs(e, t, n) {
		try {
			var r = e.onCaughtError;
			r(n.value, {
				componentStack: n.stack,
				errorBoundary: t.tag === 1 ? t.stateNode : null
			});
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Qs(e, t, n) {
		return n = Ha(n), n.tag = 3, n.payload = { element: null }, n.callback = function() {
			Xs(e, t);
		}, n;
	}
	function $s(e) {
		return e = Ha(e), e.tag = 3, e;
	}
	function ec(e, t, n, r) {
		var i = n.type.getDerivedStateFromError;
		if (typeof i == "function") {
			var a = r.value;
			e.payload = function() {
				return i(a);
			}, e.callback = function() {
				Zs(t, n, r);
			};
		}
		var o = n.stateNode;
		o !== null && typeof o.componentDidCatch == "function" && (e.callback = function() {
			Zs(t, n, r), typeof i != "function" && (ru === null ? ru = /* @__PURE__ */ new Set([this]) : ru.add(this));
			var e = r.stack;
			this.componentDidCatch(r.value, { componentStack: e === null ? "" : e });
		});
	}
	function tc(e, t, n, r, a) {
		if (n.flags |= 32768, typeof r == "object" && r && typeof r.then == "function") {
			if (t = n.alternate, t !== null && Zi(t, n, a, !0), n = no.current, n !== null) {
				switch (n.tag) {
					case 31:
					case 13: return ro === null ? Du() : n.alternate === null && Wl === 0 && (Wl = 3), n.flags &= -257, n.flags |= 65536, n.lanes = a, r === wa ? n.flags |= 16384 : (t = n.updateQueue, t === null ? n.updateQueue = /* @__PURE__ */ new Set([r]) : t.add(r), Gu(e, r, a)), !1;
					case 22: return n.flags |= 65536, r === wa ? n.flags |= 16384 : (t = n.updateQueue, t === null ? (t = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([r])
					}, n.updateQueue = t) : (n = t.retryQueue, n === null ? t.retryQueue = /* @__PURE__ */ new Set([r]) : n.add(r)), Gu(e, r, a)), !1;
				}
				throw Error(i(435, n.tag));
			}
			return Gu(e, r, a), Du(), !1;
		}
		if (R) return t = no.current, t === null ? (r !== Li && (t = Error(i(423), { cause: r }), Wi(bi(t, n))), e = e.current.alternate, e.flags |= 65536, a &= -a, e.lanes |= a, r = bi(r, n), a = Qs(e.stateNode, r, a), Ga(e, a), Wl !== 4 && (Wl = 2)) : (!(t.flags & 65536) && (t.flags |= 256), t.flags |= 65536, t.lanes = a, r !== Li && (e = Error(i(422), { cause: r }), Wi(bi(e, n)))), !1;
		var o = Error(i(520), { cause: r });
		if (o = bi(o, n), Xl === null ? Xl = [o] : Xl.push(o), Wl !== 4 && (Wl = 2), t === null) return !0;
		r = bi(r, n), n = t;
		do {
			switch (n.tag) {
				case 3: return n.flags |= 65536, e = a & -a, n.lanes |= e, e = Qs(n.stateNode, r, e), Ga(n, e), !1;
				case 1: if (t = n.type, o = n.stateNode, !(n.flags & 128) && (typeof t.getDerivedStateFromError == "function" || o !== null && typeof o.componentDidCatch == "function" && (ru === null || !ru.has(o)))) return n.flags |= 65536, a &= -a, n.lanes |= a, a = $s(a), ec(a, e, n, r), Ga(n, a), !1;
			}
			n = n.return;
		} while (n !== null);
		return !1;
	}
	var nc = Error(i(461)), rc = !1;
	function ic(e, t, n, r) {
		t.child = e === null ? Ra(t, null, n, r) : La(t, e.child, n, r);
	}
	function ac(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		if ("ref" in r) {
			var o = {};
			for (var s in r) s !== "ref" && (o[s] = r[s]);
		} else o = r;
		return $i(t), r = Co(e, t, n, o, a, i), s = Do(), e !== null && !rc ? (Oo(e, t, i), kc(e, t, i)) : (R && s && Mi(t), t.flags |= 1, ic(e, t, r, i), t.child);
	}
	function oc(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !di(a) && a.defaultProps === void 0 && n.compare === null ? (t.tag = 15, t.type = a, sc(e, t, a, r, i)) : (e = mi(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, !Ac(e, i)) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? Tr : n, n(o, r) && e.ref === t.ref) return kc(e, t, i);
		}
		return t.flags |= 1, e = fi(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function sc(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (Tr(a, r) && e.ref === t.ref) {
				if (rc = !1, t.pendingProps = r = a, Ac(e, i)) e.flags & 131072 && (rc = !0);
				else return t.lanes = e.lanes, kc(e, t, i);
			}
		}
		return hc(e, t, n, r, i);
	}
	function cc(e, t, n, r) {
		var i = r.children, a = e === null ? null : e.memoizedState;
		if (e === null && t.stateNode === null && (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), r.mode === "hidden") {
			if (t.flags & 128) {
				if (a = a === null ? n : a.baseLanes | n, e !== null) {
					for (r = t.child = e.child, i = 0; r !== null;) i = i | r.lanes | r.childLanes, r = r.sibling;
					r = i & ~a;
				} else r = 0, t.child = null;
				return uc(e, t, a, n, r);
			}
			if (n & 536870912) t.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, e !== null && ya(t, a === null ? null : a.cachePool), a === null ? eo() : $a(t, a), oo(t);
			else return r = t.lanes = 536870912, uc(e, t, a === null ? n : a.baseLanes | n, n, r);
		} else a === null ? (e !== null && ya(t, null), eo(), so(t)) : (ya(t, a.cachePool), $a(t, a), so(t), t.memoizedState = null);
		return ic(e, t, i, n), t.child;
	}
	function lc(e, t) {
		return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), t.sibling;
	}
	function uc(e, t, n, r, i) {
		var a = va();
		return a = a === null ? null : {
			parent: oa._currentValue,
			pool: a
		}, t.memoizedState = {
			baseLanes: n,
			cachePool: a
		}, e !== null && ya(t, null), eo(), oo(t), e !== null && Zi(e, t, r, !0), t.childLanes = i, null;
	}
	function dc(e, t) {
		return t = wc({
			mode: t.mode,
			children: t.children
		}, e.mode), t.ref = e.ref, e.child = t, t.return = e, t;
	}
	function fc(e, t, n) {
		return La(t, e.child, null, n), e = dc(t, t.pendingProps), e.flags |= 2, co(t), t.memoizedState = null, e;
	}
	function pc(e, t, n) {
		var r = t.pendingProps, a = !!(t.flags & 128);
		if (t.flags &= -129, e === null) {
			if (R) {
				if (r.mode === "hidden") return e = dc(t, r), t.lanes = 536870912, lc(null, e);
				if (ao(t), (e = L) ? (e = rf(e, Ii), e = e !== null && e.data === "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Di === null ? null : {
						id: Oi,
						overflow: ki
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = _i(e), n.return = t, t.child = n, Fi = t, L = null)) : e = null, e === null) throw Ri(t);
				return t.lanes = 536870912, null;
			}
			return dc(t, r);
		}
		var o = e.memoizedState;
		if (o !== null) {
			var s = o.dehydrated;
			if (ao(t), a) {
				if (t.flags & 256) t.flags &= -257, t = fc(e, t, n);
				else if (t.memoizedState !== null) t.child = e.child, t.flags |= 128, t = null;
				else throw Error(i(558));
			} else if (rc || Zi(e, t, n, !1), a = (n & e.childLanes) !== 0, rc || a) {
				if (r = q, r !== null && (s = rt(r, n), s !== 0 && s !== o.retryLane)) throw o.retryLane = s, ai(e, s), hu(r, e, s), nc;
				Du(), t = fc(e, t, n);
			} else e = o.treeContext, L = cf(s.nextSibling), Fi = t, R = !0, z = null, Ii = !1, e !== null && Pi(t, e), t = dc(t, r), t.flags |= 4096;
			return t;
		}
		return e = fi(e.child, {
			mode: r.mode,
			children: r.children
		}), e.ref = t.ref, t.child = e, e.return = t, e;
	}
	function mc(e, t) {
		var n = t.ref;
		if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
		else {
			if (typeof n != "function" && typeof n != "object") throw Error(i(284));
			(e === null || e.ref !== n) && (t.flags |= 4194816);
		}
	}
	function hc(e, t, n, r, i) {
		return $i(t), n = Co(e, t, n, r, void 0, i), r = Do(), e !== null && !rc ? (Oo(e, t, i), kc(e, t, i)) : (R && r && Mi(t), t.flags |= 1, ic(e, t, n, i), t.child);
	}
	function gc(e, t, n, r, i, a) {
		return $i(t), t.updateQueue = null, n = To(t, r, n, i), wo(e), r = Do(), e !== null && !rc ? (Oo(e, t, a), kc(e, t, a)) : (R && r && Mi(t), t.flags |= 1, ic(e, t, n, a), t.child);
	}
	function _c(e, t, n, r, i) {
		if ($i(t), t.stateNode === null) {
			var a = ci, o = n.contextType;
			typeof o == "object" && o && (a = ea(o)), a = new n(r, a), t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, a.updater = Us, t.stateNode = a, a._reactInternals = t, a = t.stateNode, a.props = r, a.state = t.memoizedState, a.refs = {}, Ba(t), o = n.contextType, a.context = typeof o == "object" && o ? ea(o) : ci, a.state = t.memoizedState, o = n.getDerivedStateFromProps, typeof o == "function" && (Hs(t, n, o, r), a.state = t.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (o = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), o !== a.state && Us.enqueueReplaceState(a, a.state, null), Ja(t, r, a, i), qa(), a.state = t.memoizedState), typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !0;
		} else if (e === null) {
			a = t.stateNode;
			var s = t.memoizedProps, c = Ks(n, s);
			a.props = c;
			var l = a.context, u = n.contextType;
			o = ci, typeof u == "object" && u && (o = ea(u));
			var d = n.getDerivedStateFromProps;
			u = typeof d == "function" || typeof a.getSnapshotBeforeUpdate == "function", s = t.pendingProps !== s, u || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (s || l !== o) && Gs(t, a, r, o), za = !1;
			var f = t.memoizedState;
			a.state = f, Ja(t, r, a, i), qa(), l = t.memoizedState, s || f !== l || za ? (typeof d == "function" && (Hs(t, n, d, r), l = t.memoizedState), (c = za || Ws(t, n, c, r, f, l, o)) ? (u || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount()), typeof a.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = l), a.props = r, a.state = l, a.context = o, r = c) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			a = t.stateNode, Va(e, t), o = t.memoizedProps, u = Ks(n, o), a.props = u, d = t.pendingProps, f = a.context, l = n.contextType, c = ci, typeof l == "object" && l && (c = ea(l)), s = n.getDerivedStateFromProps, (l = typeof s == "function" || typeof a.getSnapshotBeforeUpdate == "function") || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (o !== d || f !== c) && Gs(t, a, r, c), za = !1, f = t.memoizedState, a.state = f, Ja(t, r, a, i), qa();
			var p = t.memoizedState;
			o !== d || f !== p || za || e !== null && e.dependencies !== null && Qi(e.dependencies) ? (typeof s == "function" && (Hs(t, n, s, r), p = t.memoizedState), (u = za || Ws(t, n, u, r, f, p, c) || e !== null && e.dependencies !== null && Qi(e.dependencies)) ? (l || typeof a.UNSAFE_componentWillUpdate != "function" && typeof a.componentWillUpdate != "function" || (typeof a.componentWillUpdate == "function" && a.componentWillUpdate(r, p, c), typeof a.UNSAFE_componentWillUpdate == "function" && a.UNSAFE_componentWillUpdate(r, p, c)), typeof a.componentDidUpdate == "function" && (t.flags |= 4), typeof a.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = p), a.props = r, a.state = p, a.context = c, r = u) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return a = r, mc(e, t), r = !!(t.flags & 128), a || r ? (a = t.stateNode, n = r && typeof n.getDerivedStateFromError != "function" ? null : a.render(), t.flags |= 1, e !== null && r ? (t.child = La(t, e.child, null, i), t.child = La(t, null, n, i)) : ic(e, t, n, i), t.memoizedState = a.state, e = t.child) : e = kc(e, t, i), e;
	}
	function vc(e, t, n, r) {
		return Hi(), t.flags |= 256, ic(e, t, n, r), t.child;
	}
	var yc = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function bc(e) {
		return {
			baseLanes: e,
			cachePool: ba()
		};
	}
	function xc(e, t, n) {
		return e = e === null ? 0 : e.childLanes & ~n, t && (e |= Jl), e;
	}
	function Sc(e, t, n) {
		var r = t.pendingProps, a = !1, o = !!(t.flags & 128), s;
		if ((s = o) || (s = e !== null && e.memoizedState === null ? !1 : !!(lo.current & 2)), s && (a = !0, t.flags &= -129), s = !!(t.flags & 32), t.flags &= -33, e === null) {
			if (R) {
				if (a ? io(t) : so(t), (e = L) ? (e = rf(e, Ii), e = e !== null && e.data !== "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Di === null ? null : {
						id: Oi,
						overflow: ki
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = _i(e), n.return = t, t.child = n, Fi = t, L = null)) : e = null, e === null) throw Ri(t);
				return of(e) ? t.lanes = 32 : t.lanes = 536870912, null;
			}
			var c = r.children;
			return r = r.fallback, a ? (so(t), a = t.mode, c = wc({
				mode: "hidden",
				children: c
			}, a), r = hi(r, a, n, null), c.return = t, r.return = t, c.sibling = r, t.child = c, r = t.child, r.memoizedState = bc(n), r.childLanes = xc(e, s, n), t.memoizedState = yc, lc(null, r)) : (io(t), Cc(t, c));
		}
		var l = e.memoizedState;
		if (l !== null && (c = l.dehydrated, c !== null)) {
			if (o) t.flags & 256 ? (io(t), t.flags &= -257, t = Tc(e, t, n)) : t.memoizedState === null ? (so(t), c = r.fallback, a = t.mode, r = wc({
				mode: "visible",
				children: r.children
			}, a), c = hi(c, a, n, null), c.flags |= 2, r.return = t, c.return = t, r.sibling = c, t.child = r, La(t, e.child, null, n), r = t.child, r.memoizedState = bc(n), r.childLanes = xc(e, s, n), t.memoizedState = yc, t = lc(null, r)) : (so(t), t.child = e.child, t.flags |= 128, t = null);
			else if (io(t), of(c)) {
				if (s = c.nextSibling && c.nextSibling.dataset, s) var u = s.dgst;
				s = u, r = Error(i(419)), r.stack = "", r.digest = s, Wi({
					value: r,
					source: null,
					stack: null
				}), t = Tc(e, t, n);
			} else if (rc || Zi(e, t, n, !1), s = (n & e.childLanes) !== 0, rc || s) {
				if (s = q, s !== null && (r = rt(s, n), r !== 0 && r !== l.retryLane)) throw l.retryLane = r, ai(e, r), hu(s, e, r), nc;
				af(c) || Du(), t = Tc(e, t, n);
			} else af(c) ? (t.flags |= 192, t.child = e.child, t = null) : (e = l.treeContext, L = cf(c.nextSibling), Fi = t, R = !0, z = null, Ii = !1, e !== null && Pi(t, e), t = Cc(t, r.children), t.flags |= 4096);
			return t;
		}
		return a ? (so(t), c = r.fallback, a = t.mode, l = e.child, u = l.sibling, r = fi(l, {
			mode: "hidden",
			children: r.children
		}), r.subtreeFlags = l.subtreeFlags & 65011712, u === null ? (c = hi(c, a, n, null), c.flags |= 2) : c = fi(u, c), c.return = t, r.return = t, r.sibling = c, t.child = r, lc(null, r), r = t.child, c = e.child.memoizedState, c === null ? c = bc(n) : (a = c.cachePool, a === null ? a = ba() : (l = oa._currentValue, a = a.parent === l ? a : {
			parent: l,
			pool: l
		}), c = {
			baseLanes: c.baseLanes | n,
			cachePool: a
		}), r.memoizedState = c, r.childLanes = xc(e, s, n), t.memoizedState = yc, lc(e.child, r)) : (io(t), n = e.child, e = n.sibling, n = fi(n, {
			mode: "visible",
			children: r.children
		}), n.return = t, n.sibling = null, e !== null && (s = t.deletions, s === null ? (t.deletions = [e], t.flags |= 16) : s.push(e)), t.child = n, t.memoizedState = null, n);
	}
	function Cc(e, t) {
		return t = wc({
			mode: "visible",
			children: t
		}, e.mode), t.return = e, e.child = t;
	}
	function wc(e, t) {
		return e = ui(22, e, null, t), e.lanes = 0, e;
	}
	function Tc(e, t, n) {
		return La(t, e.child, null, n), e = Cc(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function Ec(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), Yi(e.return, t, n);
	}
	function Dc(e, t, n, r, i, a) {
		var o = e.memoizedState;
		o === null ? e.memoizedState = {
			isBackwards: t,
			rendering: null,
			renderingStartTime: 0,
			last: r,
			tail: n,
			tailMode: i,
			treeForkCount: a
		} : (o.isBackwards = t, o.rendering = null, o.renderingStartTime = 0, o.last = r, o.tail = n, o.tailMode = i, o.treeForkCount = a);
	}
	function Oc(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		r = r.children;
		var o = lo.current, s = !!(o & 2);
		if (s ? (o = o & 1 | 2, t.flags |= 128) : o &= 1, A(lo, o), ic(e, t, r, n), r = R ? wi : 0, !s && e !== null && e.flags & 128) a: for (e = t.child; e !== null;) {
			if (e.tag === 13) e.memoizedState !== null && Ec(e, n, t);
			else if (e.tag === 19) Ec(e, n, t);
			else if (e.child !== null) {
				e.child.return = e, e = e.child;
				continue;
			}
			if (e === t) break a;
			for (; e.sibling === null;) {
				if (e.return === null || e.return === t) break a;
				e = e.return;
			}
			e.sibling.return = e.return, e = e.sibling;
		}
		switch (i) {
			case "forwards":
				for (n = t.child, i = null; n !== null;) e = n.alternate, e !== null && uo(e) === null && (i = n), n = n.sibling;
				n = i, n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), Dc(t, !1, i, n, a, r);
				break;
			case "backwards":
			case "unstable_legacy-backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if (e = i.alternate, e !== null && uo(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				Dc(t, !0, n, null, a, r);
				break;
			case "together":
				Dc(t, !1, null, null, void 0, r);
				break;
			default: t.memoizedState = null;
		}
		return t.child;
	}
	function kc(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), Gl |= t.lanes, (n & t.childLanes) === 0) {
			if (e !== null) {
				if (Zi(e, t, n, !1), (n & t.childLanes) === 0) return null;
			} else return null;
		}
		if (e !== null && t.child !== e.child) throw Error(i(153));
		if (t.child !== null) {
			for (e = t.child, n = fi(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = fi(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function Ac(e, t) {
		return (e.lanes & t) !== 0 || (e = e.dependencies, !!(e !== null && Qi(e)));
	}
	function jc(e, t, n) {
		switch (t.tag) {
			case 3:
				ge(t, t.stateNode.containerInfo), Ji(t, oa, e.memoizedState.cache), Hi();
				break;
			case 27:
			case 5:
				_e(t);
				break;
			case 4:
				ge(t, t.stateNode.containerInfo);
				break;
			case 10:
				Ji(t, t.type, t.memoizedProps.value);
				break;
			case 31:
				if (t.memoizedState !== null) return t.flags |= 128, ao(t), null;
				break;
			case 13:
				var r = t.memoizedState;
				if (r !== null) return r.dehydrated === null ? (n & t.child.childLanes) === 0 ? (io(t), e = kc(e, t, n), e === null ? null : e.sibling) : Sc(e, t, n) : (io(t), t.flags |= 128, null);
				io(t);
				break;
			case 19:
				var i = !!(e.flags & 128);
				if (r = (n & t.childLanes) !== 0, r ||= (Zi(e, t, n, !1), (n & t.childLanes) !== 0), i) {
					if (r) return Oc(e, t, n);
					t.flags |= 128;
				}
				if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), A(lo, lo.current), r) break;
				return null;
			case 22: return t.lanes = 0, cc(e, t, n, t.pendingProps);
			case 24: Ji(t, oa, e.memoizedState.cache);
		}
		return kc(e, t, n);
	}
	function Mc(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps) rc = !0;
			else {
				if (!Ac(e, n) && !(t.flags & 128)) return rc = !1, jc(e, t, n);
				rc = !!(e.flags & 131072);
			}
		} else rc = !1, R && t.flags & 1048576 && ji(t, wi, t.index);
		switch (t.lanes = 0, t.tag) {
			case 16:
				a: {
					var r = t.pendingProps;
					if (e = Da(t.elementType), t.type = e, typeof e == "function") di(e) ? (r = Ks(e, r), t.tag = 1, t = _c(null, t, e, r, n)) : (t.tag = 0, t = hc(null, t, e, r, n));
					else {
						if (e != null) {
							var a = e.$$typeof;
							if (a === w) {
								t.tag = 11, t = ac(null, t, e, r, n);
								break a;
							}
							if (a === T) {
								t.tag = 14, t = oc(null, t, e, r, n);
								break a;
							}
						}
						throw t = oe(e) || e, Error(i(306, t, ""));
					}
				}
				return t;
			case 0: return hc(e, t, t.type, t.pendingProps, n);
			case 1: return r = t.type, a = Ks(r, t.pendingProps), _c(e, t, r, a, n);
			case 3:
				a: {
					if (ge(t, t.stateNode.containerInfo), e === null) throw Error(i(387));
					r = t.pendingProps;
					var o = t.memoizedState;
					a = o.element, Va(e, t), Ja(t, r, null, n);
					var s = t.memoizedState;
					if (r = s.cache, Ji(t, oa, r), r !== o.cache && Xi(t, [oa], n, !0), qa(), r = s.element, o.isDehydrated) {
						if (o = {
							element: r,
							isDehydrated: !1,
							cache: s.cache
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							t = vc(e, t, r, n);
							break a;
						}
						if (r !== a) {
							a = bi(Error(i(424)), t), Wi(a), t = vc(e, t, r, n);
							break a;
						}
						switch (e = t.stateNode.containerInfo, e.nodeType) {
							case 9:
								e = e.body;
								break;
							default: e = e.nodeName === "HTML" ? e.ownerDocument.body : e;
						}
						for (L = cf(e.firstChild), Fi = t, R = !0, z = null, Ii = !0, n = Ra(t, null, r, n), t.child = n; n;) n.flags = n.flags & -3 | 4096, n = n.sibling;
					} else {
						if (Hi(), r === a) {
							t = kc(e, t, n);
							break a;
						}
						ic(e, t, r, n);
					}
					t = t.child;
				}
				return t;
			case 26: return mc(e, t), e === null ? (n = kf(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : R || (n = t.type, e = t.pendingProps, r = Bd(me.current).createElement(n), r[I] = t, r[lt] = e, Pd(r, n, e), xt(r), t.stateNode = r) : t.memoizedState = kf(t.type, e.memoizedProps, t.pendingProps, e.memoizedState), null;
			case 27: return _e(t), e === null && R && (r = t.stateNode = ff(t.type, t.pendingProps, me.current), Fi = t, Ii = !0, a = L, Zd(t.type) ? (lf = a, L = cf(r.firstChild)) : L = a), ic(e, t, t.pendingProps.children, n), mc(e, t), e === null && (t.flags |= 4194304), t.child;
			case 5: return e === null && R && ((a = r = L) && (r = tf(r, t.type, t.pendingProps, Ii), r === null ? a = !1 : (t.stateNode = r, Fi = t, L = cf(r.firstChild), Ii = !1, a = !0)), a || Ri(t)), _e(t), a = t.type, o = t.pendingProps, s = e === null ? null : e.memoizedProps, r = o.children, Ud(a, o) ? r = null : s !== null && Ud(a, s) && (t.flags |= 32), t.memoizedState !== null && (a = Co(e, t, Eo, null, null, n), Qf._currentValue = a), mc(e, t), ic(e, t, r, n), t.child;
			case 6: return e === null && R && ((e = n = L) && (n = nf(n, t.pendingProps, Ii), n === null ? e = !1 : (t.stateNode = n, Fi = t, L = null, e = !0)), e || Ri(t)), null;
			case 13: return Sc(e, t, n);
			case 4: return ge(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = La(t, null, r, n) : ic(e, t, r, n), t.child;
			case 11: return ac(e, t, t.type, t.pendingProps, n);
			case 7: return ic(e, t, t.pendingProps, n), t.child;
			case 8: return ic(e, t, t.pendingProps.children, n), t.child;
			case 12: return ic(e, t, t.pendingProps.children, n), t.child;
			case 10: return r = t.pendingProps, Ji(t, t.type, r.value), ic(e, t, r.children, n), t.child;
			case 9: return a = t.type._context, r = t.pendingProps.children, $i(t), a = ea(a), r = r(a), t.flags |= 1, ic(e, t, r, n), t.child;
			case 14: return oc(e, t, t.type, t.pendingProps, n);
			case 15: return sc(e, t, t.type, t.pendingProps, n);
			case 19: return Oc(e, t, n);
			case 31: return pc(e, t, n);
			case 22: return cc(e, t, n, t.pendingProps);
			case 24: return $i(t), r = ea(oa), e === null ? (a = va(), a === null && (a = q, o = sa(), a.pooledCache = o, o.refCount++, o !== null && (a.pooledCacheLanes |= n), a = o), t.memoizedState = {
				parent: r,
				cache: a
			}, Ba(t), Ji(t, oa, a)) : ((e.lanes & n) !== 0 && (Va(e, t), Ja(t, null, null, n), qa()), a = e.memoizedState, o = t.memoizedState, a.parent === r ? (r = o.cache, Ji(t, oa, r), r !== a.cache && Xi(t, [oa], n, !0)) : (a = {
				parent: r,
				cache: r
			}, t.memoizedState = a, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = a), Ji(t, oa, r))), ic(e, t, t.pendingProps.children, n), t.child;
			case 29: throw t.pendingProps;
		}
		throw Error(i(156, t.tag));
	}
	function Nc(e) {
		e.flags |= 4;
	}
	function Pc(e, t, n, r, i) {
		if ((t = !!(e.mode & 32)) && (t = !1), t) {
			if (e.flags |= 16777216, (i & 335544128) === i) {
				if (e.stateNode.complete) e.flags |= 8192;
				else if (wu()) e.flags |= 8192;
				else throw Oa = wa, Sa;
			}
		} else e.flags &= -16777217;
	}
	function Fc(e, t) {
		if (t.type !== "stylesheet" || t.state.loading & 4) e.flags &= -16777217;
		else if (e.flags |= 16777216, !Wf(t)) {
			if (wu()) e.flags |= 8192;
			else throw Oa = wa, Sa;
		}
	}
	function Ic(e, t) {
		t !== null && (e.flags |= 4), e.flags & 16384 && (t = e.tag === 22 ? 536870912 : Ze(), e.lanes |= t, Yl |= t);
	}
	function Lc(e, t) {
		if (!R) switch (e.tailMode) {
			case "hidden":
				t = e.tail;
				for (var n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
				n === null ? e.tail = null : n.sibling = null;
				break;
			case "collapsed":
				n = e.tail;
				for (var r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
				r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
		}
	}
	function W(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 65011712, r |= i.flags & 65011712, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function Rc(e, t, n) {
		var r = t.pendingProps;
		switch (Ni(t), t.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14: return W(t), null;
			case 1: return W(t), null;
			case 3: return n = t.stateNode, r = null, e !== null && (r = e.memoizedState.cache), t.memoizedState.cache !== r && (t.flags |= 2048), B(oa), M(), n.pendingContext && (n.context = n.pendingContext, n.pendingContext = null), (e === null || e.child === null) && (Vi(t) ? Nc(t) : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, Ui())), W(t), null;
			case 26:
				var a = t.type, o = t.memoizedState;
				return e === null ? (Nc(t), o === null ? (W(t), Pc(t, a, null, r, n)) : (W(t), Fc(t, o))) : o ? o === e.memoizedState ? (W(t), t.flags &= -16777217) : (Nc(t), W(t), Fc(t, o)) : (e = e.memoizedProps, e !== r && Nc(t), W(t), Pc(t, a, e, r, n)), null;
			case 27:
				if (ve(t), n = me.current, a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && Nc(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return W(t), null;
					}
					e = j.current, Vi(t) ? zi(t, e) : (e = ff(a, r, n), t.stateNode = e, Nc(t));
				}
				return W(t), null;
			case 5:
				if (ve(t), a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && Nc(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return W(t), null;
					}
					if (o = j.current, Vi(t)) zi(t, o);
					else {
						var s = Bd(me.current);
						switch (o) {
							case 1:
								o = s.createElementNS("http://www.w3.org/2000/svg", a);
								break;
							case 2:
								o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
								break;
							default: switch (a) {
								case "svg":
									o = s.createElementNS("http://www.w3.org/2000/svg", a);
									break;
								case "math":
									o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
									break;
								case "script":
									o = s.createElement("div"), o.innerHTML = "<script><\/script>", o = o.removeChild(o.firstChild);
									break;
								case "select":
									o = typeof r.is == "string" ? s.createElement("select", { is: r.is }) : s.createElement("select"), r.multiple ? o.multiple = !0 : r.size && (o.size = r.size);
									break;
								default: o = typeof r.is == "string" ? s.createElement(a, { is: r.is }) : s.createElement(a);
							}
						}
						o[I] = t, o[lt] = r;
						a: for (s = t.child; s !== null;) {
							if (s.tag === 5 || s.tag === 6) o.appendChild(s.stateNode);
							else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
								s.child.return = s, s = s.child;
								continue;
							}
							if (s === t) break a;
							for (; s.sibling === null;) {
								if (s.return === null || s.return === t) break a;
								s = s.return;
							}
							s.sibling.return = s.return, s = s.sibling;
						}
						t.stateNode = o;
						a: switch (Pd(o, a, r), a) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								r = !!r.autoFocus;
								break a;
							case "img":
								r = !0;
								break a;
							default: r = !1;
						}
						r && Nc(t);
					}
				}
				return W(t), Pc(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n), null;
			case 6:
				if (e && t.stateNode != null) e.memoizedProps !== r && Nc(t);
				else {
					if (typeof r != "string" && t.stateNode === null) throw Error(i(166));
					if (e = me.current, Vi(t)) {
						if (e = t.stateNode, n = t.memoizedProps, r = null, a = Fi, a !== null) switch (a.tag) {
							case 27:
							case 5: r = a.memoizedProps;
						}
						e[I] = t, e = !!(e.nodeValue === n || r !== null && !0 === r.suppressHydrationWarning || Md(e.nodeValue, n)), e || Ri(t, !0);
					} else e = Bd(e).createTextNode(r), e[I] = t, t.stateNode = e;
				}
				return W(t), null;
			case 31:
				if (n = t.memoizedState, e === null || e.memoizedState !== null) {
					if (r = Vi(t), n !== null) {
						if (e === null) {
							if (!r) throw Error(i(318));
							if (e = t.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(557));
							e[I] = t;
						} else Hi(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						W(t), e = !1;
					} else n = Ui(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n), e = !0;
					if (!e) return t.flags & 256 ? (co(t), t) : (co(t), null);
					if (t.flags & 128) throw Error(i(558));
				}
				return W(t), null;
			case 13:
				if (r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (a = Vi(t), r !== null && r.dehydrated !== null) {
						if (e === null) {
							if (!a) throw Error(i(318));
							if (a = t.memoizedState, a = a === null ? null : a.dehydrated, !a) throw Error(i(317));
							a[I] = t;
						} else Hi(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						W(t), a = !1;
					} else a = Ui(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = a), a = !0;
					if (!a) return t.flags & 256 ? (co(t), t) : (co(t), null);
				}
				return co(t), t.flags & 128 ? (t.lanes = n, t) : (n = r !== null, e = e !== null && e.memoizedState !== null, n && (r = t.child, a = null, r.alternate !== null && r.alternate.memoizedState !== null && r.alternate.memoizedState.cachePool !== null && (a = r.alternate.memoizedState.cachePool.pool), o = null, r.memoizedState !== null && r.memoizedState.cachePool !== null && (o = r.memoizedState.cachePool.pool), o !== a && (r.flags |= 2048)), n !== e && n && (t.child.flags |= 8192), Ic(t, t.updateQueue), W(t), null);
			case 4: return M(), e === null && Sd(t.stateNode.containerInfo), W(t), null;
			case 10: return B(t.type), W(t), null;
			case 19:
				if (fe(lo), r = t.memoizedState, r === null) return W(t), null;
				if (a = !!(t.flags & 128), o = r.rendering, o === null) {
					if (a) Lc(r, !1);
					else {
						if (Wl !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if (o = uo(e), o !== null) {
								for (t.flags |= 128, Lc(r, !1), e = o.updateQueue, t.updateQueue = e, Ic(t, e), t.subtreeFlags = 0, e = n, n = t.child; n !== null;) pi(n, e), n = n.sibling;
								return A(lo, lo.current & 1 | 2), R && Ai(t, r.treeForkCount), t.child;
							}
							e = e.sibling;
						}
						r.tail !== null && F() > tu && (t.flags |= 128, a = !0, Lc(r, !1), t.lanes = 4194304);
					}
				} else {
					if (!a) {
						if (e = uo(o), e !== null) {
							if (t.flags |= 128, a = !0, e = e.updateQueue, t.updateQueue = e, Ic(t, e), Lc(r, !0), r.tail === null && r.tailMode === "hidden" && !o.alternate && !R) return W(t), null;
						} else 2 * F() - r.renderingStartTime > tu && n !== 536870912 && (t.flags |= 128, a = !0, Lc(r, !1), t.lanes = 4194304);
					}
					r.isBackwards ? (o.sibling = t.child, t.child = o) : (e = r.last, e === null ? t.child = o : e.sibling = o, r.last = o);
				}
				return r.tail === null ? (W(t), null) : (e = r.tail, r.rendering = e, r.tail = e.sibling, r.renderingStartTime = F(), e.sibling = null, n = lo.current, A(lo, a ? n & 1 | 2 : n & 1), R && Ai(t, r.treeForkCount), e);
			case 22:
			case 23: return co(t), to(), r = t.memoizedState !== null, e === null ? r && (t.flags |= 8192) : e.memoizedState !== null !== r && (t.flags |= 8192), r ? n & 536870912 && !(t.flags & 128) && (W(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : W(t), n = t.updateQueue, n !== null && Ic(t, n.retryQueue), n = null, e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), r = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (r = t.memoizedState.cachePool.pool), r !== n && (t.flags |= 2048), e !== null && fe(_a), null;
			case 24: return n = null, e !== null && (n = e.memoizedState.cache), t.memoizedState.cache !== n && (t.flags |= 2048), B(oa), W(t), null;
			case 25: return null;
			case 30: return null;
		}
		throw Error(i(156, t.tag));
	}
	function zc(e, t) {
		switch (Ni(t), t.tag) {
			case 1: return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return B(oa), M(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 26:
			case 27:
			case 5: return ve(t), null;
			case 31:
				if (t.memoizedState !== null) {
					if (co(t), t.alternate === null) throw Error(i(340));
					Hi();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 13:
				if (co(t), e = t.memoizedState, e !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(i(340));
					Hi();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return fe(lo), null;
			case 4: return M(), null;
			case 10: return B(t.type), null;
			case 22:
			case 23: return co(t), to(), e !== null && fe(_a), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 24: return B(oa), null;
			case 25: return null;
			default: return null;
		}
	}
	function Bc(e, t) {
		switch (Ni(t), t.tag) {
			case 3:
				B(oa), M();
				break;
			case 26:
			case 27:
			case 5:
				ve(t);
				break;
			case 4:
				M();
				break;
			case 31:
				t.memoizedState !== null && co(t);
				break;
			case 13:
				co(t);
				break;
			case 19:
				fe(lo);
				break;
			case 10:
				B(t.type);
				break;
			case 22:
			case 23:
				co(t), to(), e !== null && fe(_a);
				break;
			case 24: B(oa);
		}
	}
	function Vc(e, t) {
		try {
			var n = t.updateQueue, r = n === null ? null : n.lastEffect;
			if (r !== null) {
				var i = r.next;
				n = i;
				do {
					if ((n.tag & e) === e) {
						r = void 0;
						var a = n.create, o = n.inst;
						r = a(), o.destroy = r;
					}
					n = n.next;
				} while (n !== i);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Hc(e, t, n) {
		try {
			var r = t.updateQueue, i = r === null ? null : r.lastEffect;
			if (i !== null) {
				var a = i.next;
				r = a;
				do {
					if ((r.tag & e) === e) {
						var o = r.inst, s = o.destroy;
						if (s !== void 0) {
							o.destroy = void 0, i = t;
							var c = n, l = s;
							try {
								l();
							} catch (e) {
								Z(i, c, e);
							}
						}
					}
					r = r.next;
				} while (r !== a);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Uc(e) {
		var t = e.updateQueue;
		if (t !== null) {
			var n = e.stateNode;
			try {
				Xa(t, n);
			} catch (t) {
				Z(e, e.return, t);
			}
		}
	}
	function Wc(e, t, n) {
		n.props = Ks(e.type, e.memoizedProps), n.state = e.memoizedState;
		try {
			n.componentWillUnmount();
		} catch (n) {
			Z(e, t, n);
		}
	}
	function Gc(e, t) {
		try {
			var n = e.ref;
			if (n !== null) {
				switch (e.tag) {
					case 26:
					case 27:
					case 5:
						var r = e.stateNode;
						break;
					case 30:
						r = e.stateNode;
						break;
					default: r = e.stateNode;
				}
				typeof n == "function" ? e.refCleanup = n(r) : n.current = r;
			}
		} catch (n) {
			Z(e, t, n);
		}
	}
	function Kc(e, t) {
		var n = e.ref, r = e.refCleanup;
		if (n !== null) {
			if (typeof r == "function") try {
				r();
			} catch (n) {
				Z(e, t, n);
			} finally {
				e.refCleanup = null, e = e.alternate, e != null && (e.refCleanup = null);
			}
			else if (typeof n == "function") try {
				n(null);
			} catch (n) {
				Z(e, t, n);
			}
			else n.current = null;
		}
	}
	function qc(e) {
		var t = e.type, n = e.memoizedProps, r = e.stateNode;
		try {
			a: switch (t) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					n.autoFocus && r.focus();
					break a;
				case "img": n.src ? r.src = n.src : n.srcSet && (r.srcset = n.srcSet);
			}
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Jc(e, t, n) {
		try {
			var r = e.stateNode;
			Fd(r, e.type, n, t), r[lt] = t;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Yc(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && Zd(e.type) || e.tag === 4;
	}
	function Xc(e) {
		a: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || Yc(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.tag === 27 && Zd(e.type) || e.flags & 2 || e.child === null || e.tag === 4) continue a;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function Zc(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(e, t) : (t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n, t.appendChild(e), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = tn));
		else if (r !== 4 && (r === 27 && Zd(e.type) && (n = e.stateNode, t = null), e = e.child, e !== null)) for (Zc(e, t, n), e = e.sibling; e !== null;) Zc(e, t, n), e = e.sibling;
	}
	function Qc(e, t, n) {
		var r = e.tag;
		if (r === 5 || r === 6) e = e.stateNode, t ? n.insertBefore(e, t) : n.appendChild(e);
		else if (r !== 4 && (r === 27 && Zd(e.type) && (n = e.stateNode), e = e.child, e !== null)) for (Qc(e, t, n), e = e.sibling; e !== null;) Qc(e, t, n), e = e.sibling;
	}
	function $c(e) {
		var t = e.stateNode, n = e.memoizedProps;
		try {
			for (var r = e.type, i = t.attributes; i.length;) t.removeAttributeNode(i[0]);
			Pd(t, r, n), t[I] = e, t[lt] = n;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	var el = !1, tl = !1, nl = !1, rl = typeof WeakSet == "function" ? WeakSet : Set, il = null;
	function al(e, t) {
		if (e = e.containerInfo, Rd = sp, e = kr(e), Ar(e)) {
			if ("selectionStart" in e) var n = {
				start: e.selectionStart,
				end: e.selectionEnd
			};
			else a: {
				n = (n = e.ownerDocument) && n.defaultView || window;
				var r = n.getSelection && n.getSelection();
				if (r && r.rangeCount !== 0) {
					n = r.anchorNode;
					var a = r.anchorOffset, o = r.focusNode;
					r = r.focusOffset;
					try {
						n.nodeType, o.nodeType;
					} catch {
						n = null;
						break a;
					}
					var s = 0, c = -1, l = -1, u = 0, d = 0, f = e, p = null;
					b: for (;;) {
						for (var m; f !== n || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || r !== 0 && f.nodeType !== 3 || (l = s + r), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
						for (;;) {
							if (f === e) break b;
							if (p === n && ++u === a && (c = s), p === o && ++d === r && (l = s), (m = f.nextSibling) !== null) break;
							f = p, p = f.parentNode;
						}
						f = m;
					}
					n = c === -1 || l === -1 ? null : {
						start: c,
						end: l
					};
				} else n = null;
			}
			n ||= {
				start: 0,
				end: 0
			};
		} else n = null;
		for (zd = {
			focusedElem: e,
			selectionRange: n
		}, sp = !1, il = t; il !== null;) if (t = il, e = t.child, t.subtreeFlags & 1028 && e !== null) e.return = t, il = e;
		else for (; il !== null;) {
			switch (t = il, o = t.alternate, e = t.flags, t.tag) {
				case 0:
					if (e & 4 && (e = t.updateQueue, e = e === null ? null : e.events, e !== null)) for (n = 0; n < e.length; n++) a = e[n], a.ref.impl = a.nextImpl;
					break;
				case 11:
				case 15: break;
				case 1:
					if (e & 1024 && o !== null) {
						e = void 0, n = t, a = o.memoizedProps, o = o.memoizedState, r = n.stateNode;
						try {
							var h = Ks(n.type, a);
							e = r.getSnapshotBeforeUpdate(h, o), r.__reactInternalSnapshotBeforeUpdate = e;
						} catch (e) {
							Z(n, n.return, e);
						}
					}
					break;
				case 3:
					if (e & 1024) {
						if (e = t.stateNode.containerInfo, n = e.nodeType, n === 9) ef(e);
						else if (n === 1) switch (e.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								ef(e);
								break;
							default: e.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				default: if (e & 1024) throw Error(i(163));
			}
			if (e = t.sibling, e !== null) {
				e.return = t.return, il = e;
				break;
			}
			il = t.return;
		}
	}
	function ol(e, t, n) {
		var r = n.flags;
		switch (n.tag) {
			case 0:
			case 11:
			case 15:
				bl(e, n), r & 4 && Vc(5, n);
				break;
			case 1:
				if (bl(e, n), r & 4) {
					if (e = n.stateNode, t === null) try {
						e.componentDidMount();
					} catch (e) {
						Z(n, n.return, e);
					}
					else {
						var i = Ks(n.type, t.memoizedProps);
						t = t.memoizedState;
						try {
							e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
						} catch (e) {
							Z(n, n.return, e);
						}
					}
				}
				r & 64 && Uc(n), r & 512 && Gc(n, n.return);
				break;
			case 3:
				if (bl(e, n), r & 64 && (e = n.updateQueue, e !== null)) {
					if (t = null, n.child !== null) switch (n.child.tag) {
						case 27:
						case 5:
							t = n.child.stateNode;
							break;
						case 1: t = n.child.stateNode;
					}
					try {
						Xa(e, t);
					} catch (e) {
						Z(n, n.return, e);
					}
				}
				break;
			case 27: t === null && r & 4 && $c(n);
			case 26:
			case 5:
				bl(e, n), t === null && r & 4 && qc(n), r & 512 && Gc(n, n.return);
				break;
			case 12:
				bl(e, n);
				break;
			case 31:
				bl(e, n), r & 4 && dl(e, n);
				break;
			case 13:
				bl(e, n), r & 4 && fl(e, n), r & 64 && (e = n.memoizedState, e !== null && (e = e.dehydrated, e !== null && (n = Ju.bind(null, n), sf(e, n))));
				break;
			case 22:
				if (r = n.memoizedState !== null || el, !r) {
					t = t !== null && t.memoizedState !== null || tl, i = el;
					var a = tl;
					el = r, (tl = t) && !a ? Sl(e, n, !!(n.subtreeFlags & 8772)) : bl(e, n), el = i, tl = a;
				}
				break;
			case 30: break;
			default: bl(e, n);
		}
	}
	function sl(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, sl(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && gt(t)), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	var G = null, cl = !1;
	function ll(e, t, n) {
		for (n = n.child; n !== null;) ul(e, t, n), n = n.sibling;
	}
	function ul(e, t, n) {
		if (Re && typeof Re.onCommitFiberUnmount == "function") try {
			Re.onCommitFiberUnmount(Le, n);
		} catch {}
		switch (n.tag) {
			case 26:
				tl || Kc(n, t), ll(e, t, n), n.memoizedState ? n.memoizedState.count-- : n.stateNode && (n = n.stateNode, n.parentNode.removeChild(n));
				break;
			case 27:
				tl || Kc(n, t);
				var r = G, i = cl;
				Zd(n.type) && (G = n.stateNode, cl = !1), ll(e, t, n), pf(n.stateNode), G = r, cl = i;
				break;
			case 5: tl || Kc(n, t);
			case 6:
				if (r = G, i = cl, G = null, ll(e, t, n), G = r, cl = i, G !== null) {
					if (cl) try {
						(G.nodeType === 9 ? G.body : G.nodeName === "HTML" ? G.ownerDocument.body : G).removeChild(n.stateNode);
					} catch (e) {
						Z(n, t, e);
					}
					else try {
						G.removeChild(n.stateNode);
					} catch (e) {
						Z(n, t, e);
					}
				}
				break;
			case 18:
				G !== null && (cl ? (e = G, Qd(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode), Np(e)) : Qd(G, n.stateNode));
				break;
			case 4:
				r = G, i = cl, G = n.stateNode.containerInfo, cl = !0, ll(e, t, n), G = r, cl = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				Hc(2, n, t), tl || Hc(4, n, t), ll(e, t, n);
				break;
			case 1:
				tl || (Kc(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function" && Wc(n, t, r)), ll(e, t, n);
				break;
			case 21:
				ll(e, t, n);
				break;
			case 22:
				tl = (r = tl) || n.memoizedState !== null, ll(e, t, n), tl = r;
				break;
			default: ll(e, t, n);
		}
	}
	function dl(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null))) {
			e = e.dehydrated;
			try {
				Np(e);
			} catch (e) {
				Z(t, t.return, e);
			}
		}
	}
	function fl(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null && (e = e.dehydrated, e !== null)))) try {
			Np(e);
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function pl(e) {
		switch (e.tag) {
			case 31:
			case 13:
			case 19:
				var t = e.stateNode;
				return t === null && (t = e.stateNode = new rl()), t;
			case 22: return e = e.stateNode, t = e._retryCache, t === null && (t = e._retryCache = new rl()), t;
			default: throw Error(i(435, e.tag));
		}
	}
	function ml(e, t) {
		var n = pl(e);
		t.forEach(function(t) {
			if (!n.has(t)) {
				n.add(t);
				var r = Yu.bind(null, e, t);
				t.then(r, r);
			}
		});
	}
	function hl(e, t) {
		var n = t.deletions;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var a = n[r], o = e, s = t, c = s;
			a: for (; c !== null;) {
				switch (c.tag) {
					case 27:
						if (Zd(c.type)) {
							G = c.stateNode, cl = !1;
							break a;
						}
						break;
					case 5:
						G = c.stateNode, cl = !1;
						break a;
					case 3:
					case 4:
						G = c.stateNode.containerInfo, cl = !0;
						break a;
				}
				c = c.return;
			}
			if (G === null) throw Error(i(160));
			ul(o, s, a), G = null, cl = !1, o = a.alternate, o !== null && (o.return = null), a.return = null;
		}
		if (t.subtreeFlags & 13886) for (t = t.child; t !== null;) _l(t, e), t = t.sibling;
	}
	var gl = null;
	function _l(e, t) {
		var n = e.alternate, r = e.flags;
		switch (e.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				hl(t, e), vl(e), r & 4 && (Hc(3, e, e.return), Vc(3, e), Hc(5, e, e.return));
				break;
			case 1:
				hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), r & 64 && el && (e = e.updateQueue, e !== null && (r = e.callbacks, r !== null && (n = e.shared.hiddenCallbacks, e.shared.hiddenCallbacks = n === null ? r : n.concat(r))));
				break;
			case 26:
				var a = gl;
				if (hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), r & 4) {
					var o = n === null ? null : n.memoizedState;
					if (r = e.memoizedState, n === null) {
						if (r === null) {
							if (e.stateNode === null) {
								a: {
									r = e.type, n = e.memoizedProps, a = a.ownerDocument || a;
									b: switch (r) {
										case "title":
											o = a.getElementsByTagName("title")[0], (!o || o[ht] || o[I] || o.namespaceURI === "http://www.w3.org/2000/svg" || o.hasAttribute("itemprop")) && (o = a.createElement(r), a.head.insertBefore(o, a.querySelector("head > title"))), Pd(o, r, n), o[I] = e, xt(o), r = o;
											break a;
										case "link":
											var s = Vf("link", "href", a).get(r + (n.href || ""));
											if (s) {
												for (var c = 0; c < s.length; c++) if (o = s[c], o.getAttribute("href") === (n.href == null || n.href === "" ? null : n.href) && o.getAttribute("rel") === (n.rel == null ? null : n.rel) && o.getAttribute("title") === (n.title == null ? null : n.title) && o.getAttribute("crossorigin") === (n.crossOrigin == null ? null : n.crossOrigin)) {
													s.splice(c, 1);
													break b;
												}
											}
											o = a.createElement(r), Pd(o, r, n), a.head.appendChild(o);
											break;
										case "meta":
											if (s = Vf("meta", "content", a).get(r + (n.content || ""))) {
												for (c = 0; c < s.length; c++) if (o = s[c], o.getAttribute("content") === (n.content == null ? null : "" + n.content) && o.getAttribute("name") === (n.name == null ? null : n.name) && o.getAttribute("property") === (n.property == null ? null : n.property) && o.getAttribute("http-equiv") === (n.httpEquiv == null ? null : n.httpEquiv) && o.getAttribute("charset") === (n.charSet == null ? null : n.charSet)) {
													s.splice(c, 1);
													break b;
												}
											}
											o = a.createElement(r), Pd(o, r, n), a.head.appendChild(o);
											break;
										default: throw Error(i(468, r));
									}
									o[I] = e, xt(o), r = o;
								}
								e.stateNode = r;
							} else Hf(a, e.type, e.stateNode);
						} else e.stateNode = If(a, r, e.memoizedProps);
					} else o === r ? r === null && e.stateNode !== null && Jc(e, e.memoizedProps, n.memoizedProps) : (o === null ? n.stateNode !== null && (n = n.stateNode, n.parentNode.removeChild(n)) : o.count--, r === null ? Hf(a, e.type, e.stateNode) : If(a, r, e.memoizedProps));
				}
				break;
			case 27:
				hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), n !== null && r & 4 && Jc(e, e.memoizedProps, n.memoizedProps);
				break;
			case 5:
				if (hl(t, e), vl(e), r & 512 && (tl || n === null || Kc(n, n.return)), e.flags & 32) {
					a = e.stateNode;
					try {
						qt(a, "");
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				r & 4 && e.stateNode != null && (a = e.memoizedProps, Jc(e, a, n === null ? a : n.memoizedProps)), r & 1024 && (nl = !0);
				break;
			case 6:
				if (hl(t, e), vl(e), r & 4) {
					if (e.stateNode === null) throw Error(i(162));
					r = e.memoizedProps, n = e.stateNode;
					try {
						n.nodeValue = r;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				break;
			case 3:
				if (Bf = null, a = gl, gl = gf(t.containerInfo), hl(t, e), gl = a, vl(e), r & 4 && n !== null && n.memoizedState.isDehydrated) try {
					Np(t.containerInfo);
				} catch (t) {
					Z(e, e.return, t);
				}
				nl && (nl = !1, yl(e));
				break;
			case 4:
				r = gl, gl = gf(e.stateNode.containerInfo), hl(t, e), vl(e), gl = r;
				break;
			case 12:
				hl(t, e), vl(e);
				break;
			case 31:
				hl(t, e), vl(e), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, ml(e, r)));
				break;
			case 13:
				hl(t, e), vl(e), e.child.flags & 8192 && e.memoizedState !== null != (n !== null && n.memoizedState !== null) && ($l = F()), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, ml(e, r)));
				break;
			case 22:
				a = e.memoizedState !== null;
				var l = n !== null && n.memoizedState !== null, u = el, d = tl;
				if (el = u || a, tl = d || l, hl(t, e), tl = d, el = u, vl(e), r & 8192) a: for (t = e.stateNode, t._visibility = a ? t._visibility & -2 : t._visibility | 1, a && (n === null || l || el || tl || xl(e)), n = null, t = e;;) {
					if (t.tag === 5 || t.tag === 26) {
						if (n === null) {
							l = n = t;
							try {
								if (o = l.stateNode, a) s = o.style, typeof s.setProperty == "function" ? s.setProperty("display", "none", "important") : s.display = "none";
								else {
									c = l.stateNode;
									var f = l.memoizedProps.style, p = f != null && f.hasOwnProperty("display") ? f.display : null;
									c.style.display = p == null || typeof p == "boolean" ? "" : ("" + p).trim();
								}
							} catch (e) {
								Z(l, l.return, e);
							}
						}
					} else if (t.tag === 6) {
						if (n === null) {
							l = t;
							try {
								l.stateNode.nodeValue = a ? "" : l.memoizedProps;
							} catch (e) {
								Z(l, l.return, e);
							}
						}
					} else if (t.tag === 18) {
						if (n === null) {
							l = t;
							try {
								var m = l.stateNode;
								a ? $d(m, !0) : $d(l.stateNode, !1);
							} catch (e) {
								Z(l, l.return, e);
							}
						}
					} else if ((t.tag !== 22 && t.tag !== 23 || t.memoizedState === null || t === e) && t.child !== null) {
						t.child.return = t, t = t.child;
						continue;
					}
					if (t === e) break a;
					for (; t.sibling === null;) {
						if (t.return === null || t.return === e) break a;
						n === t && (n = null), t = t.return;
					}
					n === t && (n = null), t.sibling.return = t.return, t = t.sibling;
				}
				r & 4 && (r = e.updateQueue, r !== null && (n = r.retryQueue, n !== null && (r.retryQueue = null, ml(e, n))));
				break;
			case 19:
				hl(t, e), vl(e), r & 4 && (r = e.updateQueue, r !== null && (e.updateQueue = null, ml(e, r)));
				break;
			case 30: break;
			case 21: break;
			default: hl(t, e), vl(e);
		}
	}
	function vl(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				for (var n, r = e.return; r !== null;) {
					if (Yc(r)) {
						n = r;
						break;
					}
					r = r.return;
				}
				if (n == null) throw Error(i(160));
				switch (n.tag) {
					case 27:
						var a = n.stateNode;
						Qc(e, Xc(e), a);
						break;
					case 5:
						var o = n.stateNode;
						n.flags & 32 && (qt(o, ""), n.flags &= -33), Qc(e, Xc(e), o);
						break;
					case 3:
					case 4:
						var s = n.stateNode.containerInfo;
						Zc(e, Xc(e), s);
						break;
					default: throw Error(i(161));
				}
			} catch (t) {
				Z(e, e.return, t);
			}
			e.flags &= -3;
		}
		t & 4096 && (e.flags &= -4097);
	}
	function yl(e) {
		if (e.subtreeFlags & 1024) for (e = e.child; e !== null;) {
			var t = e;
			yl(t), t.tag === 5 && t.flags & 1024 && t.stateNode.reset(), e = e.sibling;
		}
	}
	function bl(e, t) {
		if (t.subtreeFlags & 8772) for (t = t.child; t !== null;) ol(e, t.alternate, t), t = t.sibling;
	}
	function xl(e) {
		for (e = e.child; e !== null;) {
			var t = e;
			switch (t.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					Hc(4, t, t.return), xl(t);
					break;
				case 1:
					Kc(t, t.return);
					var n = t.stateNode;
					typeof n.componentWillUnmount == "function" && Wc(t, t.return, n), xl(t);
					break;
				case 27: pf(t.stateNode);
				case 26:
				case 5:
					Kc(t, t.return), xl(t);
					break;
				case 22:
					t.memoizedState === null && xl(t);
					break;
				case 30:
					xl(t);
					break;
				default: xl(t);
			}
			e = e.sibling;
		}
	}
	function Sl(e, t, n) {
		for (n &&= !!(t.subtreeFlags & 8772), t = t.child; t !== null;) {
			var r = t.alternate, i = e, a = t, o = a.flags;
			switch (a.tag) {
				case 0:
				case 11:
				case 15:
					Sl(i, a, n), Vc(4, a);
					break;
				case 1:
					if (Sl(i, a, n), r = a, i = r.stateNode, typeof i.componentDidMount == "function") try {
						i.componentDidMount();
					} catch (e) {
						Z(r, r.return, e);
					}
					if (r = a, i = r.updateQueue, i !== null) {
						var s = r.stateNode;
						try {
							var c = i.shared.hiddenCallbacks;
							if (c !== null) for (i.shared.hiddenCallbacks = null, i = 0; i < c.length; i++) Ya(c[i], s);
						} catch (e) {
							Z(r, r.return, e);
						}
					}
					n && o & 64 && Uc(a), Gc(a, a.return);
					break;
				case 27: $c(a);
				case 26:
				case 5:
					Sl(i, a, n), n && r === null && o & 4 && qc(a), Gc(a, a.return);
					break;
				case 12:
					Sl(i, a, n);
					break;
				case 31:
					Sl(i, a, n), n && o & 4 && dl(i, a);
					break;
				case 13:
					Sl(i, a, n), n && o & 4 && fl(i, a);
					break;
				case 22:
					a.memoizedState === null && Sl(i, a, n), Gc(a, a.return);
					break;
				case 30: break;
				default: Sl(i, a, n);
			}
			t = t.sibling;
		}
	}
	function Cl(e, t) {
		var n = null;
		e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== n && (e != null && e.refCount++, n != null && ca(n));
	}
	function wl(e, t) {
		e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && ca(e));
	}
	function Tl(e, t, n, r) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) El(e, t, n, r), t = t.sibling;
	}
	function El(e, t, n, r) {
		var i = t.flags;
		switch (t.tag) {
			case 0:
			case 11:
			case 15:
				Tl(e, t, n, r), i & 2048 && Vc(9, t);
				break;
			case 1:
				Tl(e, t, n, r);
				break;
			case 3:
				Tl(e, t, n, r), i & 2048 && (e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && ca(e)));
				break;
			case 12:
				if (i & 2048) {
					Tl(e, t, n, r), e = t.stateNode;
					try {
						var a = t.memoizedProps, o = a.id, s = a.onPostCommit;
						typeof s == "function" && s(o, t.alternate === null ? "mount" : "update", e.passiveEffectDuration, -0);
					} catch (e) {
						Z(t, t.return, e);
					}
				} else Tl(e, t, n, r);
				break;
			case 31:
				Tl(e, t, n, r);
				break;
			case 13:
				Tl(e, t, n, r);
				break;
			case 23: break;
			case 22:
				a = t.stateNode, o = t.alternate, t.memoizedState === null ? a._visibility & 2 ? Tl(e, t, n, r) : (a._visibility |= 2, Dl(e, t, n, r, !!(t.subtreeFlags & 10256) || !1)) : a._visibility & 2 ? Tl(e, t, n, r) : Ol(e, t), i & 2048 && Cl(o, t);
				break;
			case 24:
				Tl(e, t, n, r), i & 2048 && wl(t.alternate, t);
				break;
			default: Tl(e, t, n, r);
		}
	}
	function Dl(e, t, n, r, i) {
		for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null;) {
			var a = e, o = t, s = n, c = r, l = o.flags;
			switch (o.tag) {
				case 0:
				case 11:
				case 15:
					Dl(a, o, s, c, i), Vc(8, o);
					break;
				case 23: break;
				case 22:
					var u = o.stateNode;
					o.memoizedState === null ? (u._visibility |= 2, Dl(a, o, s, c, i)) : u._visibility & 2 ? Dl(a, o, s, c, i) : Ol(a, o), i && l & 2048 && Cl(o.alternate, o);
					break;
				case 24:
					Dl(a, o, s, c, i), i && l & 2048 && wl(o.alternate, o);
					break;
				default: Dl(a, o, s, c, i);
			}
			t = t.sibling;
		}
	}
	function Ol(e, t) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) {
			var n = e, r = t, i = r.flags;
			switch (r.tag) {
				case 22:
					Ol(n, r), i & 2048 && Cl(r.alternate, r);
					break;
				case 24:
					Ol(n, r), i & 2048 && wl(r.alternate, r);
					break;
				default: Ol(n, r);
			}
			t = t.sibling;
		}
	}
	var kl = 8192;
	function Al(e, t, n) {
		if (e.subtreeFlags & kl) for (e = e.child; e !== null;) jl(e, t, n), e = e.sibling;
	}
	function jl(e, t, n) {
		switch (e.tag) {
			case 26:
				Al(e, t, n), e.flags & kl && e.memoizedState !== null && Gf(n, gl, e.memoizedState, e.memoizedProps);
				break;
			case 5:
				Al(e, t, n);
				break;
			case 3:
			case 4:
				var r = gl;
				gl = gf(e.stateNode.containerInfo), Al(e, t, n), gl = r;
				break;
			case 22:
				e.memoizedState === null && (r = e.alternate, r !== null && r.memoizedState !== null ? (r = kl, kl = 16777216, Al(e, t, n), kl = r) : Al(e, t, n));
				break;
			default: Al(e, t, n);
		}
	}
	function Ml(e) {
		var t = e.alternate;
		if (t !== null && (e = t.child, e !== null)) {
			t.child = null;
			do
				t = e.sibling, e.sibling = null, e = t;
			while (e !== null);
		}
	}
	function Nl(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				il = r, Il(r, e);
			}
			Ml(e);
		}
		if (e.subtreeFlags & 10256) for (e = e.child; e !== null;) Pl(e), e = e.sibling;
	}
	function Pl(e) {
		switch (e.tag) {
			case 0:
			case 11:
			case 15:
				Nl(e), e.flags & 2048 && Hc(9, e, e.return);
				break;
			case 3:
				Nl(e);
				break;
			case 12:
				Nl(e);
				break;
			case 22:
				var t = e.stateNode;
				e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3, Fl(e)) : Nl(e);
				break;
			default: Nl(e);
		}
	}
	function Fl(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				il = r, Il(r, e);
			}
			Ml(e);
		}
		for (e = e.child; e !== null;) {
			switch (t = e, t.tag) {
				case 0:
				case 11:
				case 15:
					Hc(8, t, t.return), Fl(t);
					break;
				case 22:
					n = t.stateNode, n._visibility & 2 && (n._visibility &= -3, Fl(t));
					break;
				default: Fl(t);
			}
			e = e.sibling;
		}
	}
	function Il(e, t) {
		for (; il !== null;) {
			var n = il;
			switch (n.tag) {
				case 0:
				case 11:
				case 15:
					Hc(8, n, t);
					break;
				case 23:
				case 22:
					if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
						var r = n.memoizedState.cachePool.pool;
						r != null && r.refCount++;
					}
					break;
				case 24: ca(n.memoizedState.cache);
			}
			if (r = n.child, r !== null) r.return = n, il = r;
			else a: for (n = e; il !== null;) {
				r = il;
				var i = r.sibling, a = r.return;
				if (sl(r), r === n) {
					il = null;
					break a;
				}
				if (i !== null) {
					i.return = a, il = i;
					break a;
				}
				il = a;
			}
		}
	}
	var Ll = {
		getCacheForType: function(e) {
			var t = ea(oa), n = t.data.get(e);
			return n === void 0 && (n = e(), t.data.set(e, n)), n;
		},
		cacheSignal: function() {
			return ea(oa).controller.signal;
		}
	}, Rl = typeof WeakMap == "function" ? WeakMap : Map, K = 0, q = null, J = null, Y = 0, X = 0, zl = null, Bl = !1, Vl = !1, Hl = !1, Ul = 0, Wl = 0, Gl = 0, Kl = 0, ql = 0, Jl = 0, Yl = 0, Xl = null, Zl = null, Ql = !1, $l = 0, eu = 0, tu = Infinity, nu = null, ru = null, iu = 0, au = null, ou = null, su = 0, cu = 0, lu = null, uu = null, du = 0, fu = null;
	function pu() {
		return K & 2 && Y !== 0 ? Y & -Y : O.T === null ? ot() : dd();
	}
	function mu() {
		if (Jl === 0) {
			if (!(Y & 536870912) || R) {
				var e = Ge;
				Ge <<= 1, !(Ge & 3932160) && (Ge = 262144), Jl = e;
			} else Jl = 536870912;
		}
		return e = no.current, e !== null && (e.flags |= 32), Jl;
	}
	function hu(e, t, n) {
		(e === q && (X === 2 || X === 9) || e.cancelPendingCommit !== null) && (Su(e, 0), yu(e, Y, Jl, !1)), $e(e, n), K & 2 && e === q || (e === q && (!(K & 2) && (Kl |= n), Wl === 4 && yu(e, Y, Jl, !1)), rd(e));
	}
	function gu(e, t, n) {
		if (K & 6) throw Error(i(327));
		var r = !n && !(t & 127) && (t & e.expiredLanes) === 0 || Ye(e, t), a = r ? Au(e, t) : Ou(e, t, !0), o = r;
		do {
			if (a === 0) {
				Vl && !r && yu(e, t, 0, !1);
				break;
			}
			if (n = e.current.alternate, o && !vu(n)) a = Ou(e, t, !1), o = !1;
			else {
				if (a === 2) {
					if (o = t, e.errorRecoveryDisabledLanes & o) var s = 0;
					else s = e.pendingLanes & -536870913, s = s === 0 ? s & 536870912 ? 536870912 : 0 : s;
					if (s !== 0) {
						t = s;
						a: {
							var c = e;
							a = Xl;
							var l = c.current.memoizedState.isDehydrated;
							if (l && (Su(c, s).flags |= 256), s = Ou(c, s, !1), s !== 2) {
								if (Hl && !l) {
									c.errorRecoveryDisabledLanes |= o, Kl |= o, a = 4;
									break a;
								}
								o = Zl, Zl = a, o !== null && (Zl === null ? Zl = o : Zl.push.apply(Zl, o));
							}
							a = s;
						}
						if (o = !1, a !== 2) continue;
					}
				}
				if (a === 1) {
					Su(e, 0), yu(e, t, 0, !0);
					break;
				}
				a: {
					switch (r = e, o = a, o) {
						case 0:
						case 1: throw Error(i(345));
						case 4: if ((t & 4194048) !== t) break;
						case 6:
							yu(r, t, Jl, !Bl);
							break a;
						case 2:
							Zl = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(i(329));
					}
					if ((t & 62914560) === t && (a = $l + 300 - F(), 10 < a)) {
						if (yu(r, t, Jl, !Bl), Je(r, 0, !0) !== 0) break a;
						su = t, r.timeoutHandle = Kd(_u.bind(null, r, n, Zl, nu, Ql, t, Jl, Kl, Yl, Bl, o, "Throttled", -0, 0), a);
						break a;
					}
					_u(r, n, Zl, nu, Ql, t, Jl, Kl, Yl, Bl, o, null, -0, 0);
				}
				break;
			}
		} while (1);
		rd(e);
	}
	function _u(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		if (e.timeoutHandle = -1, d = t.subtreeFlags, d & 8192 || (d & 16785408) == 16785408) {
			d = {
				stylesheets: null,
				count: 0,
				imgCount: 0,
				imgBytes: 0,
				suspenseyImages: [],
				waitingForImages: !0,
				waitingForViewTransition: !1,
				unsuspend: tn
			}, jl(t, a, d);
			var m = (a & 62914560) === a ? $l - F() : (a & 4194048) === a ? eu - F() : 0;
			if (m = qf(d, m), m !== null) {
				su = a, e.cancelPendingCommit = m(Lu.bind(null, e, t, a, n, r, i, o, s, c, u, d, null, f, p)), yu(e, a, o, !l);
				return;
			}
		}
		Lu(e, t, a, n, r, i, o, s, c);
	}
	function vu(e) {
		for (var t = e;;) {
			var n = t.tag;
			if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue, n !== null && (n = n.stores, n !== null))) for (var r = 0; r < n.length; r++) {
				var i = n[r], a = i.getSnapshot;
				i = i.value;
				try {
					if (!wr(a(), i)) return !1;
				} catch {
					return !1;
				}
			}
			if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
			else {
				if (t === e) break;
				for (; t.sibling === null;) {
					if (t.return === null || t.return === e) return !0;
					t = t.return;
				}
				t.sibling.return = t.return, t = t.sibling;
			}
		}
		return !0;
	}
	function yu(e, t, n, r) {
		t &= ~ql, t &= ~Kl, e.suspendedLanes |= t, e.pingedLanes &= ~t, r && (e.warmLanes |= t), r = e.expirationTimes;
		for (var i = t; 0 < i;) {
			var a = 31 - Be(i), o = 1 << a;
			r[a] = -1, i &= ~o;
		}
		n !== 0 && tt(e, n, t);
	}
	function bu() {
		return K & 6 ? !0 : (id(0, !1), !1);
	}
	function xu() {
		if (J !== null) {
			if (X === 0) var e = J.return;
			else e = J, qi = Ki = null, ko(e), ja = null, Ma = 0, e = J;
			for (; e !== null;) Bc(e.alternate, e), e = e.return;
			J = null;
		}
	}
	function Su(e, t) {
		var n = e.timeoutHandle;
		n !== -1 && (e.timeoutHandle = -1, qd(n)), n = e.cancelPendingCommit, n !== null && (e.cancelPendingCommit = null, n()), su = 0, xu(), q = e, J = n = fi(e.current, null), Y = t, X = 0, zl = null, Bl = !1, Vl = Ye(e, t), Hl = !1, Yl = Jl = ql = Kl = Gl = Wl = 0, Zl = Xl = null, Ql = !1, t & 8 && (t |= t & 32);
		var r = e.entangledLanes;
		if (r !== 0) for (e = e.entanglements, r &= t; 0 < r;) {
			var i = 31 - Be(r), a = 1 << i;
			t |= e[i], r &= ~a;
		}
		return Ul = t, ni(), n;
	}
	function Cu(e, t) {
		V = null, O.H = Rs, t === xa || t === Ca ? (t = ka(), X = 3) : t === Sa ? (t = ka(), X = 4) : X = t === nc ? 8 : typeof t == "object" && t && typeof t.then == "function" ? 6 : 1, zl = t, J === null && (Wl = 1, Xs(e, bi(t, e.current)));
	}
	function wu() {
		var e = no.current;
		return e === null ? !0 : (Y & 4194048) === Y ? ro === null : (Y & 62914560) === Y || Y & 536870912 ? e === ro : !1;
	}
	function Tu() {
		var e = O.H;
		return O.H = Rs, e === null ? Rs : e;
	}
	function Eu() {
		var e = O.A;
		return O.A = Ll, e;
	}
	function Du() {
		Wl = 4, Bl || (Y & 4194048) !== Y && no.current !== null || (Vl = !0), !(Gl & 134217727) && !(Kl & 134217727) || q === null || yu(q, Y, Jl, !1);
	}
	function Ou(e, t, n) {
		var r = K;
		K |= 2;
		var i = Tu(), a = Eu();
		(q !== e || Y !== t) && (nu = null, Su(e, t)), t = !1;
		var o = Wl;
		a: do
			try {
				if (X !== 0 && J !== null) {
					var s = J, c = zl;
					switch (X) {
						case 8:
							xu(), o = 6;
							break a;
						case 3:
						case 2:
						case 9:
						case 6:
							no.current === null && (t = !0);
							var l = X;
							if (X = 0, zl = null, Pu(e, s, c, l), n && Vl) {
								o = 0;
								break a;
							}
							break;
						default: l = X, X = 0, zl = null, Pu(e, s, c, l);
					}
				}
				ku(), o = Wl;
				break;
			} catch (t) {
				Cu(e, t);
			}
		while (1);
		return t && e.shellSuspendCounter++, qi = Ki = null, K = r, O.H = i, O.A = a, J === null && (q = null, Y = 0, ni()), o;
	}
	function ku() {
		for (; J !== null;) Mu(J);
	}
	function Au(e, t) {
		var n = K;
		K |= 2;
		var r = Tu(), a = Eu();
		q !== e || Y !== t ? (nu = null, tu = F() + 500, Su(e, t)) : Vl = Ye(e, t);
		a: do
			try {
				if (X !== 0 && J !== null) {
					t = J;
					var o = zl;
					b: switch (X) {
						case 1:
							X = 0, zl = null, Pu(e, t, o, 1);
							break;
						case 2:
						case 9:
							if (Ta(o)) {
								X = 0, zl = null, Nu(t);
								break;
							}
							t = function() {
								X !== 2 && X !== 9 || q !== e || (X = 7), rd(e);
							}, o.then(t, t);
							break a;
						case 3:
							X = 7;
							break a;
						case 4:
							X = 5;
							break a;
						case 7:
							Ta(o) ? (X = 0, zl = null, Nu(t)) : (X = 0, zl = null, Pu(e, t, o, 7));
							break;
						case 5:
							var s = null;
							switch (J.tag) {
								case 26: s = J.memoizedState;
								case 5:
								case 27:
									var c = J;
									if (s ? Wf(s) : c.stateNode.complete) {
										X = 0, zl = null;
										var l = c.sibling;
										if (l !== null) J = l;
										else {
											var u = c.return;
											u === null ? J = null : (J = u, Fu(u));
										}
										break b;
									}
							}
							X = 0, zl = null, Pu(e, t, o, 5);
							break;
						case 6:
							X = 0, zl = null, Pu(e, t, o, 6);
							break;
						case 8:
							xu(), Wl = 6;
							break a;
						default: throw Error(i(462));
					}
				}
				ju();
				break;
			} catch (t) {
				Cu(e, t);
			}
		while (1);
		return qi = Ki = null, O.H = r, O.A = a, K = n, J === null ? (q = null, Y = 0, ni(), Wl) : 0;
	}
	function ju() {
		for (; J !== null && !De();) Mu(J);
	}
	function Mu(e) {
		var t = Mc(e.alternate, e, Ul);
		e.memoizedProps = e.pendingProps, t === null ? Fu(e) : J = t;
	}
	function Nu(e) {
		var t = e, n = t.alternate;
		switch (t.tag) {
			case 15:
			case 0:
				t = gc(n, t, t.pendingProps, t.type, void 0, Y);
				break;
			case 11:
				t = gc(n, t, t.pendingProps, t.type.render, t.ref, Y);
				break;
			case 5: ko(t);
			default: Bc(n, t), t = J = pi(t, Ul), t = Mc(n, t, Ul);
		}
		e.memoizedProps = e.pendingProps, t === null ? Fu(e) : J = t;
	}
	function Pu(e, t, n, r) {
		qi = Ki = null, ko(t), ja = null, Ma = 0;
		var i = t.return;
		try {
			if (tc(e, i, t, n, Y)) {
				Wl = 1, Xs(e, bi(n, e.current)), J = null;
				return;
			}
		} catch (t) {
			if (i !== null) throw J = i, t;
			Wl = 1, Xs(e, bi(n, e.current)), J = null;
			return;
		}
		t.flags & 32768 ? (R || r === 1 ? e = !0 : Vl || Y & 536870912 ? e = !1 : (Bl = e = !0, (r === 2 || r === 9 || r === 3 || r === 6) && (r = no.current, r !== null && r.tag === 13 && (r.flags |= 16384))), Iu(t, e)) : Fu(t);
	}
	function Fu(e) {
		var t = e;
		do {
			if (t.flags & 32768) {
				Iu(t, Bl);
				return;
			}
			e = t.return;
			var n = Rc(t.alternate, t, Ul);
			if (n !== null) {
				J = n;
				return;
			}
			if (t = t.sibling, t !== null) {
				J = t;
				return;
			}
			J = t = e;
		} while (t !== null);
		Wl === 0 && (Wl = 5);
	}
	function Iu(e, t) {
		do {
			var n = zc(e.alternate, e);
			if (n !== null) {
				n.flags &= 32767, J = n;
				return;
			}
			if (n = e.return, n !== null && (n.flags |= 32768, n.subtreeFlags = 0, n.deletions = null), !t && (e = e.sibling, e !== null)) {
				J = e;
				return;
			}
			J = e = n;
		} while (e !== null);
		Wl = 6, J = null;
	}
	function Lu(e, t, n, r, a, o, s, c, l) {
		e.cancelPendingCommit = null;
		do
			Hu();
		while (iu !== 0);
		if (K & 6) throw Error(i(327));
		if (t !== null) {
			if (t === e.current) throw Error(i(177));
			if (o = t.lanes | t.childLanes, o |= ti, et(e, n, o, s, c, l), e === q && (J = q = null, Y = 0), ou = t, au = e, su = n, cu = o, lu = a, uu = r, t.subtreeFlags & 10256 || t.flags & 10256 ? (e.callbackNode = null, e.callbackPriority = 0, Xu(Me, function() {
				return Uu(), null;
			})) : (e.callbackNode = null, e.callbackPriority = 0), r = !!(t.flags & 13878), t.subtreeFlags & 13878 || r) {
				r = O.T, O.T = null, a = k.p, k.p = 2, s = K, K |= 4;
				try {
					al(e, t, n);
				} finally {
					K = s, k.p = a, O.T = r;
				}
			}
			iu = 1, Ru(), zu(), Bu();
		}
	}
	function Ru() {
		if (iu === 1) {
			iu = 0;
			var e = au, t = ou, n = !!(t.flags & 13878);
			if (t.subtreeFlags & 13878 || n) {
				n = O.T, O.T = null;
				var r = k.p;
				k.p = 2;
				var i = K;
				K |= 4;
				try {
					_l(t, e);
					var a = zd, o = kr(e.containerInfo), s = a.focusedElem, c = a.selectionRange;
					if (o !== s && s && s.ownerDocument && Or(s.ownerDocument.documentElement, s)) {
						if (c !== null && Ar(s)) {
							var l = c.start, u = c.end;
							if (u === void 0 && (u = l), "selectionStart" in s) s.selectionStart = l, s.selectionEnd = Math.min(u, s.value.length);
							else {
								var d = s.ownerDocument || document, f = d && d.defaultView || window;
								if (f.getSelection) {
									var p = f.getSelection(), m = s.textContent.length, h = Math.min(c.start, m), g = c.end === void 0 ? h : Math.min(c.end, m);
									!p.extend && h > g && (o = g, g = h, h = o);
									var _ = Dr(s, h), v = Dr(s, g);
									if (_ && v && (p.rangeCount !== 1 || p.anchorNode !== _.node || p.anchorOffset !== _.offset || p.focusNode !== v.node || p.focusOffset !== v.offset)) {
										var y = d.createRange();
										y.setStart(_.node, _.offset), p.removeAllRanges(), h > g ? (p.addRange(y), p.extend(v.node, v.offset)) : (y.setEnd(v.node, v.offset), p.addRange(y));
									}
								}
							}
						}
						for (d = [], p = s; p = p.parentNode;) p.nodeType === 1 && d.push({
							element: p,
							left: p.scrollLeft,
							top: p.scrollTop
						});
						for (typeof s.focus == "function" && s.focus(), s = 0; s < d.length; s++) {
							var b = d[s];
							b.element.scrollLeft = b.left, b.element.scrollTop = b.top;
						}
					}
					sp = !!Rd, zd = Rd = null;
				} finally {
					K = i, k.p = r, O.T = n;
				}
			}
			e.current = t, iu = 2;
		}
	}
	function zu() {
		if (iu === 2) {
			iu = 0;
			var e = au, t = ou, n = !!(t.flags & 8772);
			if (t.subtreeFlags & 8772 || n) {
				n = O.T, O.T = null;
				var r = k.p;
				k.p = 2;
				var i = K;
				K |= 4;
				try {
					ol(e, t.alternate, t);
				} finally {
					K = i, k.p = r, O.T = n;
				}
			}
			iu = 3;
		}
	}
	function Bu() {
		if (iu === 4 || iu === 3) {
			iu = 0, Oe();
			var e = au, t = ou, n = su, r = uu;
			t.subtreeFlags & 10256 || t.flags & 10256 ? iu = 5 : (iu = 0, ou = au = null, Vu(e, e.pendingLanes));
			var i = e.pendingLanes;
			if (i === 0 && (ru = null), at(n), t = t.stateNode, Re && typeof Re.onCommitFiberRoot == "function") try {
				Re.onCommitFiberRoot(Le, t, void 0, (t.current.flags & 128) == 128);
			} catch {}
			if (r !== null) {
				t = O.T, i = k.p, k.p = 2, O.T = null;
				try {
					for (var a = e.onRecoverableError, o = 0; o < r.length; o++) {
						var s = r[o];
						a(s.value, { componentStack: s.stack });
					}
				} finally {
					O.T = t, k.p = i;
				}
			}
			su & 3 && Hu(), rd(e), i = e.pendingLanes, n & 261930 && i & 42 ? e === fu ? du++ : (du = 0, fu = e) : du = 0, id(0, !1);
		}
	}
	function Vu(e, t) {
		(e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache, t != null && (e.pooledCache = null, ca(t)));
	}
	function Hu() {
		return Ru(), zu(), Bu(), Uu();
	}
	function Uu() {
		if (iu !== 5) return !1;
		var e = au, t = cu;
		cu = 0;
		var n = at(su), r = O.T, a = k.p;
		try {
			k.p = 32 > n ? 32 : n, O.T = null, n = lu, lu = null;
			var o = au, s = su;
			if (iu = 0, ou = au = null, su = 0, K & 6) throw Error(i(331));
			var c = K;
			if (K |= 4, Pl(o.current), El(o, o.current, s, n), K = c, id(0, !1), Re && typeof Re.onPostCommitFiberRoot == "function") try {
				Re.onPostCommitFiberRoot(Le, o);
			} catch {}
			return !0;
		} finally {
			k.p = a, O.T = r, Vu(e, t);
		}
	}
	function Wu(e, t, n) {
		t = bi(n, t), t = Qs(e.stateNode, t, 2), e = Ua(e, t, 2), e !== null && ($e(e, 2), rd(e));
	}
	function Z(e, t, n) {
		if (e.tag === 3) Wu(e, e, n);
		else for (; t !== null;) {
			if (t.tag === 3) {
				Wu(t, e, n);
				break;
			}
			if (t.tag === 1) {
				var r = t.stateNode;
				if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (ru === null || !ru.has(r))) {
					e = bi(n, e), n = $s(2), r = Ua(t, n, 2), r !== null && (ec(n, r, t, e), $e(r, 2), rd(r));
					break;
				}
			}
			t = t.return;
		}
	}
	function Gu(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new Rl();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else i = r.get(t), i === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (Hl = !0, i.add(n), e = Ku.bind(null, e, t, n), t.then(e, e));
	}
	function Ku(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), e.pingedLanes |= e.suspendedLanes & n, e.warmLanes &= ~n, q === e && (Y & n) === n && (Wl === 4 || Wl === 3 && (Y & 62914560) === Y && 300 > F() - $l ? !(K & 2) && Su(e, 0) : ql |= n, Yl === Y && (Yl = 0)), rd(e);
	}
	function qu(e, t) {
		t === 0 && (t = Ze()), e = ai(e, t), e !== null && ($e(e, t), rd(e));
	}
	function Ju(e) {
		var t = e.memoizedState, n = 0;
		t !== null && (n = t.retryLane), qu(e, n);
	}
	function Yu(e, t) {
		var n = 0;
		switch (e.tag) {
			case 31:
			case 13:
				var r = e.stateNode, a = e.memoizedState;
				a !== null && (n = a.retryLane);
				break;
			case 19:
				r = e.stateNode;
				break;
			case 22:
				r = e.stateNode._retryCache;
				break;
			default: throw Error(i(314));
		}
		r !== null && r.delete(t), qu(e, n);
	}
	function Xu(e, t) {
		return P(e, t);
	}
	var Zu = null, Qu = null, $u = !1, ed = !1, td = !1, nd = 0;
	function rd(e) {
		e !== Qu && e.next === null && (Qu === null ? Zu = Qu = e : Qu = Qu.next = e), ed = !0, $u || ($u = !0, ud());
	}
	function id(e, t) {
		if (!td && ed) {
			td = !0;
			do
				for (var n = !1, r = Zu; r !== null;) {
					if (!t) {
						if (e !== 0) {
							var i = r.pendingLanes;
							if (i === 0) var a = 0;
							else {
								var o = r.suspendedLanes, s = r.pingedLanes;
								a = (1 << 31 - Be(42 | e) + 1) - 1, a &= i & ~(o & ~s), a = a & 201326741 ? a & 201326741 | 1 : a ? a | 2 : 0;
							}
							a !== 0 && (n = !0, ld(r, a));
						} else a = Y, a = Je(r, r === q ? a : 0, r.cancelPendingCommit !== null || r.timeoutHandle !== -1), !(a & 3) || Ye(r, a) || (n = !0, ld(r, a));
					}
					r = r.next;
				}
			while (n);
			td = !1;
		}
	}
	function ad() {
		od();
	}
	function od() {
		ed = $u = !1;
		var e = 0;
		nd !== 0 && Gd() && (e = nd);
		for (var t = F(), n = null, r = Zu; r !== null;) {
			var i = r.next, a = sd(r, t);
			a === 0 ? (r.next = null, n === null ? Zu = i : n.next = i, i === null && (Qu = n)) : (n = r, (e !== 0 || a & 3) && (ed = !0)), r = i;
		}
		iu !== 0 && iu !== 5 || id(e, !1), nd !== 0 && (nd = 0);
	}
	function sd(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes & -62914561; 0 < a;) {
			var o = 31 - Be(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = Xe(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
		if (t = q, n = Y, n = Je(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r = e.callbackNode, n === 0 || e === t && (X === 2 || X === 9) || e.cancelPendingCommit !== null) return r !== null && r !== null && Ee(r), e.callbackNode = null, e.callbackPriority = 0;
		if (!(n & 3) || Ye(e, n)) {
			if (t = n & -n, t === e.callbackPriority) return t;
			switch (r !== null && Ee(r), at(n)) {
				case 2:
				case 8:
					n = je;
					break;
				case 32:
					n = Me;
					break;
				case 268435456:
					n = Pe;
					break;
				default: n = Me;
			}
			return r = cd.bind(null, e), n = P(n, r), e.callbackPriority = t, e.callbackNode = n, t;
		}
		return r !== null && r !== null && Ee(r), e.callbackPriority = 2, e.callbackNode = null, 2;
	}
	function cd(e, t) {
		if (iu !== 0 && iu !== 5) return e.callbackNode = null, e.callbackPriority = 0, null;
		var n = e.callbackNode;
		if (Hu() && e.callbackNode !== n) return null;
		var r = Y;
		return r = Je(e, e === q ? r : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r === 0 ? null : (gu(e, r, t), sd(e, F()), e.callbackNode != null && e.callbackNode === n ? cd.bind(null, e) : null);
	}
	function ld(e, t) {
		if (Hu()) return null;
		gu(e, t, !0);
	}
	function ud() {
		Yd(function() {
			K & 6 ? P(Ae, ad) : od();
		});
	}
	function dd() {
		if (nd === 0) {
			var e = da;
			e === 0 && (e = We, We <<= 1, !(We & 261888) && (We = 256)), nd = e;
		}
		return nd;
	}
	function fd(e) {
		return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : en("" + e);
	}
	function pd(e, t) {
		var n = t.ownerDocument.createElement("input");
		return n.name = t.name, n.value = t.value, e.id && n.setAttribute("form", e.id), t.parentNode.insertBefore(n, t), e = new FormData(e), n.parentNode.removeChild(n), e;
	}
	function md(e, t, n, r, i) {
		if (t === "submit" && n && n.stateNode === i) {
			var a = fd((i[lt] || null).action), o = r.submitter;
			o && (t = (t = o[lt] || null) ? fd(t.formAction) : o.getAttribute("formAction"), t !== null && (a = t, o = null));
			var s = new Cn("action", "action", null, r, i);
			e.push({
				event: s,
				listeners: [{
					instance: null,
					listener: function() {
						if (r.defaultPrevented) {
							if (nd !== 0) {
								var e = o ? pd(i, o) : new FormData(i);
								ws(n, {
									pending: !0,
									data: e,
									method: i.method,
									action: a
								}, null, e);
							}
						} else typeof a == "function" && (s.preventDefault(), e = o ? pd(i, o) : new FormData(i), ws(n, {
							pending: !0,
							data: e,
							method: i.method,
							action: a
						}, a, e));
					},
					currentTarget: i
				}]
			});
		}
	}
	for (var hd = 0; hd < Xr.length; hd++) {
		var gd = Xr[hd];
		Zr(gd.toLowerCase(), "on" + (gd[0].toUpperCase() + gd.slice(1)));
	}
	Zr(Hr, "onAnimationEnd"), Zr(Ur, "onAnimationIteration"), Zr(Wr, "onAnimationStart"), Zr("dblclick", "onDoubleClick"), Zr("focusin", "onFocus"), Zr("focusout", "onBlur"), Zr(Gr, "onTransitionRun"), Zr(Kr, "onTransitionStart"), Zr(qr, "onTransitionCancel"), Zr(Jr, "onTransitionEnd"), Tt("onMouseEnter", ["mouseout", "mouseover"]), Tt("onMouseLeave", ["mouseout", "mouseover"]), Tt("onPointerEnter", ["pointerout", "pointerover"]), Tt("onPointerLeave", ["pointerout", "pointerover"]), wt("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), wt("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), wt("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), wt("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), wt("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), wt("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var _d = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), vd = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(_d));
	function yd(e, t) {
		t = !!(t & 4);
		for (var n = 0; n < e.length; n++) {
			var r = e[n], i = r.event;
			r = r.listeners;
			a: {
				var a = void 0;
				if (t) for (var o = r.length - 1; 0 <= o; o--) {
					var s = r[o], c = s.instance, l = s.currentTarget;
					if (s = s.listener, c !== a && i.isPropagationStopped()) break a;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						Qr(e);
					}
					i.currentTarget = null, a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break a;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						Qr(e);
					}
					i.currentTarget = null, a = c;
				}
			}
		}
	}
	function Q(e, t) {
		var n = t[dt];
		n === void 0 && (n = t[dt] = /* @__PURE__ */ new Set());
		var r = e + "__bubble";
		n.has(r) || (Cd(t, e, 2, !1), n.add(r));
	}
	function bd(e, t, n) {
		var r = 0;
		t && (r |= 4), Cd(n, e, r, t);
	}
	var xd = "_reactListening" + Math.random().toString(36).slice(2);
	function Sd(e) {
		if (!e[xd]) {
			e[xd] = !0, St.forEach(function(t) {
				t !== "selectionchange" && (vd.has(t) || bd(t, !1, e), bd(t, !0, e));
			});
			var t = e.nodeType === 9 ? e : e.ownerDocument;
			t === null || t[xd] || (t[xd] = !0, bd("selectionchange", !1, t));
		}
	}
	function Cd(e, t, n, r) {
		switch (mp(t)) {
			case 2:
				var i = cp;
				break;
			case 8:
				i = lp;
				break;
			default: i = up;
		}
		n = i.bind(null, t, n, e), i = void 0, !fn || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
			capture: !0,
			passive: i
		}) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, { passive: i });
	}
	function wd(e, t, n, r, i) {
		var a = r;
		if (!(t & 1) && !(t & 2) && r !== null) a: for (;;) {
			if (r === null) return;
			var s = r.tag;
			if (s === 3 || s === 4) {
				var c = r.stateNode.containerInfo;
				if (c === i) break;
				if (s === 4) for (s = r.return; s !== null;) {
					var l = s.tag;
					if ((l === 3 || l === 4) && s.stateNode.containerInfo === i) return;
					s = s.return;
				}
				for (; c !== null;) {
					if (s = _t(c), s === null) return;
					if (l = s.tag, l === 5 || l === 6 || l === 26 || l === 27) {
						r = a = s;
						continue a;
					}
					c = c.parentNode;
				}
			}
			r = r.return;
		}
		ln(function() {
			var r = a, i = rn(n), s = [];
			a: {
				var c = Yr.get(e);
				if (c !== void 0) {
					var l = Cn, u = e;
					switch (e) {
						case "keypress": if (vn(n) === 0) break a;
						case "keydown":
						case "keyup":
							l = Vn;
							break;
						case "focusin":
							u = "focus", l = Mn;
							break;
						case "focusout":
							u = "blur", l = Mn;
							break;
						case "beforeblur":
						case "afterblur":
							l = Mn;
							break;
						case "click": if (n.button === 2) break a;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							l = An;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							l = jn;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							l = Un;
							break;
						case Hr:
						case Ur:
						case Wr:
							l = Nn;
							break;
						case Jr:
							l = Wn;
							break;
						case "scroll":
						case "scrollend":
							l = Tn;
							break;
						case "wheel":
							l = Gn;
							break;
						case "copy":
						case "cut":
						case "paste":
							l = Pn;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							l = Hn;
							break;
						case "toggle":
						case "beforetoggle": l = Kn;
					}
					var d = !!(t & 4), f = !d && (e === "scroll" || e === "scrollend"), p = d ? c === null ? null : c + "Capture" : c;
					d = [];
					for (var m = r, h; m !== null;) {
						var g = m;
						if (h = g.stateNode, g = g.tag, g !== 5 && g !== 26 && g !== 27 || h === null || p === null || (g = un(m, p), g != null && d.push(Td(m, g, h))), f) break;
						m = m.return;
					}
					0 < d.length && (c = new l(c, u, null, n, i), s.push({
						event: c,
						listeners: d
					}));
				}
			}
			if (!(t & 7)) {
				a: {
					if (c = e === "mouseover" || e === "pointerover", l = e === "mouseout" || e === "pointerout", c && n !== nn && (u = n.relatedTarget || n.fromElement) && (_t(u) || u[ut])) break a;
					if ((l || c) && (c = i.window === i ? i : (c = i.ownerDocument) ? c.defaultView || c.parentWindow : window, l ? (u = n.relatedTarget || n.toElement, l = r, u = u ? _t(u) : null, u !== null && (f = o(u), d = u.tag, u !== f || d !== 5 && d !== 27 && d !== 6) && (u = null)) : (l = null, u = r), l !== u)) {
						if (d = An, g = "onMouseLeave", p = "onMouseEnter", m = "mouse", (e === "pointerout" || e === "pointerover") && (d = Hn, g = "onPointerLeave", p = "onPointerEnter", m = "pointer"), f = l == null ? c : yt(l), h = u == null ? c : yt(u), c = new d(g, m + "leave", l, n, i), c.target = f, c.relatedTarget = h, g = null, _t(i) === r && (d = new d(p, m + "enter", u, n, i), d.target = h, d.relatedTarget = f, g = d), f = g, l && u) b: {
							for (d = Dd, p = l, m = u, h = 0, g = p; g; g = d(g)) h++;
							g = 0;
							for (var _ = m; _; _ = d(_)) g++;
							for (; 0 < h - g;) p = d(p), h--;
							for (; 0 < g - h;) m = d(m), g--;
							for (; h--;) {
								if (p === m || m !== null && p === m.alternate) {
									d = p;
									break b;
								}
								p = d(p), m = d(m);
							}
							d = null;
						}
						else d = null;
						l !== null && Od(s, c, l, d, !1), u !== null && f !== null && Od(s, f, u, d, !0);
					}
				}
				a: {
					if (c = r ? yt(r) : window, l = c.nodeName && c.nodeName.toLowerCase(), l === "select" || l === "input" && c.type === "file") var v = fr;
					else if (or(c)) {
						if (pr) v = Sr;
						else {
							v = br;
							var y = yr;
						}
					} else l = c.nodeName, !l || l.toLowerCase() !== "input" || c.type !== "checkbox" && c.type !== "radio" ? r && Zt(r.elementType) && (v = fr) : v = xr;
					if (v &&= v(e, r)) {
						sr(s, v, n, i);
						break a;
					}
					y && y(e, c, r), e === "focusout" && r && c.type === "number" && r.memoizedProps.value != null && Ut(c, "number", c.value);
				}
				switch (y = r ? yt(r) : window, e) {
					case "focusin":
						(or(y) || y.contentEditable === "true") && (Mr = y, Nr = r, Pr = null);
						break;
					case "focusout":
						Pr = Nr = Mr = null;
						break;
					case "mousedown":
						Fr = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						Fr = !1, Ir(s, n, i);
						break;
					case "selectionchange": if (jr) break;
					case "keydown":
					case "keyup": Ir(s, n, i);
				}
				var b;
				if (Jn) b: {
					switch (e) {
						case "compositionstart":
							var x = "onCompositionStart";
							break b;
						case "compositionend":
							x = "onCompositionEnd";
							break b;
						case "compositionupdate":
							x = "onCompositionUpdate";
							break b;
					}
					x = void 0;
				}
				else nr ? er(e, n) && (x = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (x = "onCompositionStart");
				x && (Zn && n.locale !== "ko" && (nr || x !== "onCompositionStart" ? x === "onCompositionEnd" && nr && (b = _n()) : (mn = i, hn = "value" in mn ? mn.value : mn.textContent, nr = !0)), y = Ed(r, x), 0 < y.length && (x = new Fn(x, e, null, n, i), s.push({
					event: x,
					listeners: y
				}), b ? x.data = b : (b = tr(n), b !== null && (x.data = b)))), (b = Xn ? rr(e, n) : ir(e, n)) && (x = Ed(r, "onBeforeInput"), 0 < x.length && (y = new Fn("onBeforeInput", "beforeinput", null, n, i), s.push({
					event: y,
					listeners: x
				}), y.data = b)), md(s, e, r, n, i);
			}
			yd(s, t);
		});
	}
	function Td(e, t, n) {
		return {
			instance: e,
			listener: t,
			currentTarget: n
		};
	}
	function Ed(e, t) {
		for (var n = t + "Capture", r = []; e !== null;) {
			var i = e, a = i.stateNode;
			if (i = i.tag, i !== 5 && i !== 26 && i !== 27 || a === null || (i = un(e, n), i != null && r.unshift(Td(e, i, a)), i = un(e, t), i != null && r.push(Td(e, i, a))), e.tag === 3) return r;
			e = e.return;
		}
		return [];
	}
	function Dd(e) {
		if (e === null) return null;
		do
			e = e.return;
		while (e && e.tag !== 5 && e.tag !== 27);
		return e || null;
	}
	function Od(e, t, n, r, i) {
		for (var a = t._reactName, o = []; n !== null && n !== r;) {
			var s = n, c = s.alternate, l = s.stateNode;
			if (s = s.tag, c !== null && c === r) break;
			s !== 5 && s !== 26 && s !== 27 || l === null || (c = l, i ? (l = un(n, a), l != null && o.unshift(Td(n, l, c))) : i || (l = un(n, a), l != null && o.push(Td(n, l, c)))), n = n.return;
		}
		o.length !== 0 && e.push({
			event: t,
			listeners: o
		});
	}
	var kd = /\r\n?/g, Ad = /\u0000|\uFFFD/g;
	function jd(e) {
		return (typeof e == "string" ? e : "" + e).replace(kd, "\n").replace(Ad, "");
	}
	function Md(e, t) {
		return t = jd(t), jd(e) === t;
	}
	function $(e, t, n, r, a, o) {
		switch (n) {
			case "children":
				typeof r == "string" ? t === "body" || t === "textarea" && r === "" || qt(e, r) : (typeof r == "number" || typeof r == "bigint") && t !== "body" && qt(e, "" + r);
				break;
			case "className":
				jt(e, "class", r);
				break;
			case "tabIndex":
				jt(e, "tabindex", r);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				jt(e, n, r);
				break;
			case "style":
				Xt(e, r, o);
				break;
			case "data": if (t !== "object") {
				jt(e, "data", r);
				break;
			}
			case "src":
			case "href":
				if (r === "" && (t !== "a" || n !== "href") || r == null || typeof r == "function" || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = en("" + r), e.setAttribute(n, r);
				break;
			case "action":
			case "formAction":
				if (typeof r == "function") {
					e.setAttribute(n, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				}
				if (typeof o == "function" && (n === "formAction" ? (t !== "input" && $(e, t, "name", a.name, a, null), $(e, t, "formEncType", a.formEncType, a, null), $(e, t, "formMethod", a.formMethod, a, null), $(e, t, "formTarget", a.formTarget, a, null)) : ($(e, t, "encType", a.encType, a, null), $(e, t, "method", a.method, a, null), $(e, t, "target", a.target, a, null))), r == null || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = en("" + r), e.setAttribute(n, r);
				break;
			case "onClick":
				r != null && (e.onclick = tn);
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				break;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				break;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						e.innerHTML = n;
					}
				}
				break;
			case "multiple":
				e.multiple = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "muted":
				e.muted = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref": break;
			case "autoFocus": break;
			case "xlinkHref":
				if (r == null || typeof r == "function" || typeof r == "boolean" || typeof r == "symbol") {
					e.removeAttribute("xlink:href");
					break;
				}
				n = en("" + r), e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "" + r) : e.removeAttribute(n);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				r && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "") : e.removeAttribute(n);
				break;
			case "capture":
			case "download":
				!0 === r ? e.setAttribute(n, "") : !1 !== r && r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				r != null && typeof r != "function" && typeof r != "symbol" && !isNaN(r) && 1 <= r ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "rowSpan":
			case "start":
				r == null || typeof r == "function" || typeof r == "symbol" || isNaN(r) ? e.removeAttribute(n) : e.setAttribute(n, r);
				break;
			case "popover":
				Q("beforetoggle", e), Q("toggle", e), At(e, "popover", r);
				break;
			case "xlinkActuate":
				Mt(e, "http://www.w3.org/1999/xlink", "xlink:actuate", r);
				break;
			case "xlinkArcrole":
				Mt(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", r);
				break;
			case "xlinkRole":
				Mt(e, "http://www.w3.org/1999/xlink", "xlink:role", r);
				break;
			case "xlinkShow":
				Mt(e, "http://www.w3.org/1999/xlink", "xlink:show", r);
				break;
			case "xlinkTitle":
				Mt(e, "http://www.w3.org/1999/xlink", "xlink:title", r);
				break;
			case "xlinkType":
				Mt(e, "http://www.w3.org/1999/xlink", "xlink:type", r);
				break;
			case "xmlBase":
				Mt(e, "http://www.w3.org/XML/1998/namespace", "xml:base", r);
				break;
			case "xmlLang":
				Mt(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", r);
				break;
			case "xmlSpace":
				Mt(e, "http://www.w3.org/XML/1998/namespace", "xml:space", r);
				break;
			case "is":
				At(e, "is", r);
				break;
			case "innerText":
			case "textContent": break;
			default: (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") && (n = Qt.get(n) || n, At(e, n, r));
		}
	}
	function Nd(e, t, n, r, a, o) {
		switch (n) {
			case "style":
				Xt(e, r, o);
				break;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						e.innerHTML = n;
					}
				}
				break;
			case "children":
				typeof r == "string" ? qt(e, r) : (typeof r == "number" || typeof r == "bigint") && qt(e, "" + r);
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				break;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				break;
			case "onClick":
				r != null && (e.onclick = tn);
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref": break;
			case "innerText":
			case "textContent": break;
			default: if (!Ct.hasOwnProperty(n)) a: {
				if (n[0] === "o" && n[1] === "n" && (a = n.endsWith("Capture"), t = n.slice(2, a ? n.length - 7 : void 0), o = e[lt] || null, o = o == null ? null : o[n], typeof o == "function" && e.removeEventListener(t, o, a), typeof r == "function")) {
					typeof o != "function" && o !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)), e.addEventListener(t, r, a);
					break a;
				}
				n in e ? e[n] = r : !0 === r ? e.setAttribute(n, "") : At(e, n, r);
			}
		}
	}
	function Pd(e, t, n) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				Q("error", e), Q("load", e);
				var r = !1, a = !1, o;
				for (o in n) if (n.hasOwnProperty(o)) {
					var s = n[o];
					if (s != null) switch (o) {
						case "src":
							r = !0;
							break;
						case "srcSet":
							a = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(i(137, t));
						default: $(e, t, o, s, n, null);
					}
				}
				a && $(e, t, "srcSet", n.srcSet, n, null), r && $(e, t, "src", n.src, n, null);
				return;
			case "input":
				Q("invalid", e);
				var c = o = s = a = null, l = null, u = null;
				for (r in n) if (n.hasOwnProperty(r)) {
					var d = n[r];
					if (d != null) switch (r) {
						case "name":
							a = d;
							break;
						case "type":
							s = d;
							break;
						case "checked":
							l = d;
							break;
						case "defaultChecked":
							u = d;
							break;
						case "value":
							o = d;
							break;
						case "defaultValue":
							c = d;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (d != null) throw Error(i(137, t));
							break;
						default: $(e, t, r, d, n, null);
					}
				}
				Ht(e, o, c, l, u, s, a, !1);
				return;
			case "select":
				for (a in Q("invalid", e), r = s = o = null, n) if (n.hasOwnProperty(a) && (c = n[a], c != null)) switch (a) {
					case "value":
						o = c;
						break;
					case "defaultValue":
						s = c;
						break;
					case "multiple": r = c;
					default: $(e, t, a, c, n, null);
				}
				t = o, n = s, e.multiple = !!r, t == null ? n != null && Wt(e, !!r, n, !0) : Wt(e, !!r, t, !1);
				return;
			case "textarea":
				for (s in Q("invalid", e), o = a = r = null, n) if (n.hasOwnProperty(s) && (c = n[s], c != null)) switch (s) {
					case "value":
						r = c;
						break;
					case "defaultValue":
						a = c;
						break;
					case "children":
						o = c;
						break;
					case "dangerouslySetInnerHTML":
						if (c != null) throw Error(i(91));
						break;
					default: $(e, t, s, c, n, null);
				}
				Kt(e, r, a, o);
				return;
			case "option":
				for (l in n) if (n.hasOwnProperty(l) && (r = n[l], r != null)) switch (l) {
					case "selected":
						e.selected = r && typeof r != "function" && typeof r != "symbol";
						break;
					default: $(e, t, l, r, n, null);
				}
				return;
			case "dialog":
				Q("beforetoggle", e), Q("toggle", e), Q("cancel", e), Q("close", e);
				break;
			case "iframe":
			case "object":
				Q("load", e);
				break;
			case "video":
			case "audio":
				for (r = 0; r < _d.length; r++) Q(_d[r], e);
				break;
			case "image":
				Q("error", e), Q("load", e);
				break;
			case "details":
				Q("toggle", e);
				break;
			case "embed":
			case "source":
			case "link": Q("error", e), Q("load", e);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (u in n) if (n.hasOwnProperty(u) && (r = n[u], r != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(i(137, t));
					default: $(e, t, u, r, n, null);
				}
				return;
			default: if (Zt(t)) {
				for (d in n) n.hasOwnProperty(d) && (r = n[d], r !== void 0 && Nd(e, t, d, r, n, void 0));
				return;
			}
		}
		for (c in n) n.hasOwnProperty(c) && (r = n[c], r != null && $(e, t, c, r, n, null));
	}
	function Fd(e, t, n, r) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var a = null, o = null, s = null, c = null, l = null, u = null, d = null;
				for (m in n) {
					var f = n[m];
					if (n.hasOwnProperty(m) && f != null) switch (m) {
						case "checked": break;
						case "value": break;
						case "defaultValue": l = f;
						default: r.hasOwnProperty(m) || $(e, t, m, null, r, f);
					}
				}
				for (var p in r) {
					var m = r[p];
					if (f = n[p], r.hasOwnProperty(p) && (m != null || f != null)) switch (p) {
						case "type":
							o = m;
							break;
						case "name":
							a = m;
							break;
						case "checked":
							u = m;
							break;
						case "defaultChecked":
							d = m;
							break;
						case "value":
							s = m;
							break;
						case "defaultValue":
							c = m;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (m != null) throw Error(i(137, t));
							break;
						default: m !== f && $(e, t, p, m, r, f);
					}
				}
				Vt(e, s, c, l, u, d, o, a);
				return;
			case "select":
				for (o in m = s = c = p = null, n) if (l = n[o], n.hasOwnProperty(o) && l != null) switch (o) {
					case "value": break;
					case "multiple": m = l;
					default: r.hasOwnProperty(o) || $(e, t, o, null, r, l);
				}
				for (a in r) if (o = r[a], l = n[a], r.hasOwnProperty(a) && (o != null || l != null)) switch (a) {
					case "value":
						p = o;
						break;
					case "defaultValue":
						c = o;
						break;
					case "multiple": s = o;
					default: o !== l && $(e, t, a, o, r, l);
				}
				t = c, n = s, r = m, p == null ? !!r != !!n && (t == null ? Wt(e, !!n, n ? [] : "", !1) : Wt(e, !!n, t, !0)) : Wt(e, !!n, p, !1);
				return;
			case "textarea":
				for (c in m = p = null, n) if (a = n[c], n.hasOwnProperty(c) && a != null && !r.hasOwnProperty(c)) switch (c) {
					case "value": break;
					case "children": break;
					default: $(e, t, c, null, r, a);
				}
				for (s in r) if (a = r[s], o = n[s], r.hasOwnProperty(s) && (a != null || o != null)) switch (s) {
					case "value":
						p = a;
						break;
					case "defaultValue":
						m = a;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (a != null) throw Error(i(91));
						break;
					default: a !== o && $(e, t, s, a, r, o);
				}
				Gt(e, p, m);
				return;
			case "option":
				for (var h in n) if (p = n[h], n.hasOwnProperty(h) && p != null && !r.hasOwnProperty(h)) switch (h) {
					case "selected":
						e.selected = !1;
						break;
					default: $(e, t, h, null, r, p);
				}
				for (l in r) if (p = r[l], m = n[l], r.hasOwnProperty(l) && p !== m && (p != null || m != null)) switch (l) {
					case "selected":
						e.selected = p && typeof p != "function" && typeof p != "symbol";
						break;
					default: $(e, t, l, p, r, m);
				}
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var g in n) p = n[g], n.hasOwnProperty(g) && p != null && !r.hasOwnProperty(g) && $(e, t, g, null, r, p);
				for (u in r) if (p = r[u], m = n[u], r.hasOwnProperty(u) && p !== m && (p != null || m != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (p != null) throw Error(i(137, t));
						break;
					default: $(e, t, u, p, r, m);
				}
				return;
			default: if (Zt(t)) {
				for (var _ in n) p = n[_], n.hasOwnProperty(_) && p !== void 0 && !r.hasOwnProperty(_) && Nd(e, t, _, void 0, r, p);
				for (d in r) p = r[d], m = n[d], !r.hasOwnProperty(d) || p === m || p === void 0 && m === void 0 || Nd(e, t, d, p, r, m);
				return;
			}
		}
		for (var v in n) p = n[v], n.hasOwnProperty(v) && p != null && !r.hasOwnProperty(v) && $(e, t, v, null, r, p);
		for (f in r) p = r[f], m = n[f], !r.hasOwnProperty(f) || p === m || p == null && m == null || $(e, t, f, p, r, m);
	}
	function Id(e) {
		switch (e) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function Ld() {
		if (typeof performance.getEntriesByType == "function") {
			for (var e = 0, t = 0, n = performance.getEntriesByType("resource"), r = 0; r < n.length; r++) {
				var i = n[r], a = i.transferSize, o = i.initiatorType, s = i.duration;
				if (a && s && Id(o)) {
					for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
						var c = n[r], l = c.startTime;
						if (l > s) break;
						var u = c.transferSize, d = c.initiatorType;
						u && Id(d) && (c = c.responseEnd, o += u * (c < s ? 1 : (s - l) / (c - l)));
					}
					if (--r, t += 8 * (a + o) / (i.duration / 1e3), e++, 10 < e) break;
				}
			}
			if (0 < e) return t / e / 1e6;
		}
		return navigator.connection && (e = navigator.connection.downlink, typeof e == "number") ? e : 5;
	}
	var Rd = null, zd = null;
	function Bd(e) {
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	function Vd(e) {
		switch (e) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function Hd(e, t) {
		if (e === 0) switch (t) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return e === 1 && t === "foreignObject" ? 0 : e;
	}
	function Ud(e, t) {
		return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
	}
	var Wd = null;
	function Gd() {
		var e = window.event;
		return e && e.type === "popstate" ? e !== Wd && (Wd = e, !0) : (Wd = null, !1);
	}
	var Kd = typeof setTimeout == "function" ? setTimeout : void 0, qd = typeof clearTimeout == "function" ? clearTimeout : void 0, Jd = typeof Promise == "function" ? Promise : void 0, Yd = typeof queueMicrotask == "function" ? queueMicrotask : Jd === void 0 ? Kd : function(e) {
		return Jd.resolve(null).then(e).catch(Xd);
	};
	function Xd(e) {
		setTimeout(function() {
			throw e;
		});
	}
	function Zd(e) {
		return e === "head";
	}
	function Qd(e, t) {
		var n = t, r = 0;
		do {
			var i = n.nextSibling;
			if (e.removeChild(n), i && i.nodeType === 8) {
				if (n = i.data, n === "/$" || n === "/&") {
					if (r === 0) {
						e.removeChild(i), Np(t);
						return;
					}
					r--;
				} else if (n === "$" || n === "$?" || n === "$~" || n === "$!" || n === "&") r++;
				else if (n === "html") pf(e.ownerDocument.documentElement);
				else if (n === "head") {
					n = e.ownerDocument.head, pf(n);
					for (var a = n.firstChild; a;) {
						var o = a.nextSibling, s = a.nodeName;
						a[ht] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && a.rel.toLowerCase() === "stylesheet" || n.removeChild(a), a = o;
					}
				} else n === "body" && pf(e.ownerDocument.body);
			}
			n = i;
		} while (n);
		Np(t);
	}
	function $d(e, t) {
		var n = e;
		e = 0;
		do {
			var r = n.nextSibling;
			if (n.nodeType === 1 ? t ? (n._stashedDisplay = n.style.display, n.style.display = "none") : (n.style.display = n._stashedDisplay || "", n.getAttribute("style") === "" && n.removeAttribute("style")) : n.nodeType === 3 && (t ? (n._stashedText = n.nodeValue, n.nodeValue = "") : n.nodeValue = n._stashedText || ""), r && r.nodeType === 8) {
				if (n = r.data, n === "/$") {
					if (e === 0) break;
					e--;
				} else n !== "$" && n !== "$?" && n !== "$~" && n !== "$!" || e++;
			}
			n = r;
		} while (n);
	}
	function ef(e) {
		var t = e.firstChild;
		for (t && t.nodeType === 10 && (t = t.nextSibling); t;) {
			var n = t;
			switch (t = t.nextSibling, n.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					ef(n), gt(n);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if (n.rel.toLowerCase() === "stylesheet") continue;
			}
			e.removeChild(n);
		}
	}
	function tf(e, t, n, r) {
		for (; e.nodeType === 1;) {
			var i = n;
			if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
				if (!r && (e.nodeName !== "INPUT" || e.type !== "hidden")) break;
			} else if (!r) {
				if (t === "input" && e.type === "hidden") {
					var a = i.name == null ? null : "" + i.name;
					if (i.type === "hidden" && e.getAttribute("name") === a) return e;
				} else return e;
			} else if (!e[ht]) switch (t) {
				case "meta":
					if (!e.hasAttribute("itemprop")) break;
					return e;
				case "link":
					if (a = e.getAttribute("rel"), a === "stylesheet" && e.hasAttribute("data-precedence") || a !== i.rel || e.getAttribute("href") !== (i.href == null || i.href === "" ? null : i.href) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin) || e.getAttribute("title") !== (i.title == null ? null : i.title)) break;
					return e;
				case "style":
					if (e.hasAttribute("data-precedence")) break;
					return e;
				case "script":
					if (a = e.getAttribute("src"), (a !== (i.src == null ? null : i.src) || e.getAttribute("type") !== (i.type == null ? null : i.type) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin)) && a && e.hasAttribute("async") && !e.hasAttribute("itemprop")) break;
					return e;
				default: return e;
			}
			if (e = cf(e.nextSibling), e === null) break;
		}
		return null;
	}
	function nf(e, t, n) {
		if (t === "") return null;
		for (; e.nodeType !== 3;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !n || (e = cf(e.nextSibling), e === null)) return null;
		return e;
	}
	function rf(e, t) {
		for (; e.nodeType !== 8;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !t || (e = cf(e.nextSibling), e === null)) return null;
		return e;
	}
	function af(e) {
		return e.data === "$?" || e.data === "$~";
	}
	function of(e) {
		return e.data === "$!" || e.data === "$?" && e.ownerDocument.readyState !== "loading";
	}
	function sf(e, t) {
		var n = e.ownerDocument;
		if (e.data === "$~") e._reactRetry = t;
		else if (e.data !== "$?" || n.readyState !== "loading") t();
		else {
			var r = function() {
				t(), n.removeEventListener("DOMContentLoaded", r);
			};
			n.addEventListener("DOMContentLoaded", r), e._reactRetry = r;
		}
	}
	function cf(e) {
		for (; e != null; e = e.nextSibling) {
			var t = e.nodeType;
			if (t === 1 || t === 3) break;
			if (t === 8) {
				if (t = e.data, t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F") break;
				if (t === "/$" || t === "/&") return null;
			}
		}
		return e;
	}
	var lf = null;
	function uf(e) {
		e = e.nextSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "/$" || n === "/&") {
					if (t === 0) return cf(e.nextSibling);
					t--;
				} else n !== "$" && n !== "$!" && n !== "$?" && n !== "$~" && n !== "&" || t++;
			}
			e = e.nextSibling;
		}
		return null;
	}
	function df(e) {
		e = e.previousSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "$" || n === "$!" || n === "$?" || n === "$~" || n === "&") {
					if (t === 0) return e;
					t--;
				} else n !== "/$" && n !== "/&" || t++;
			}
			e = e.previousSibling;
		}
		return null;
	}
	function ff(e, t, n) {
		switch (t = Bd(n), e) {
			case "html":
				if (e = t.documentElement, !e) throw Error(i(452));
				return e;
			case "head":
				if (e = t.head, !e) throw Error(i(453));
				return e;
			case "body":
				if (e = t.body, !e) throw Error(i(454));
				return e;
			default: throw Error(i(451));
		}
	}
	function pf(e) {
		for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
		gt(e);
	}
	var mf = /* @__PURE__ */ new Map(), hf = /* @__PURE__ */ new Set();
	function gf(e) {
		return typeof e.getRootNode == "function" ? e.getRootNode() : e.nodeType === 9 ? e : e.ownerDocument;
	}
	var _f = k.d;
	k.d = {
		f: vf,
		r: yf,
		D: Sf,
		C: Cf,
		L: wf,
		m: Tf,
		X: Df,
		S: Ef,
		M: Of
	};
	function vf() {
		var e = _f.f(), t = bu();
		return e || t;
	}
	function yf(e) {
		var t = vt(e);
		t !== null && t.tag === 5 && t.type === "form" ? Es(t) : _f.r(e);
	}
	var bf = typeof document > "u" ? null : document;
	function xf(e, t, n) {
		var r = bf;
		if (r && typeof t == "string" && t) {
			var i = Bt(t);
			i = "link[rel=\"" + e + "\"][href=\"" + i + "\"]", typeof n == "string" && (i += "[crossorigin=\"" + n + "\"]"), hf.has(i) || (hf.add(i), e = {
				rel: e,
				crossOrigin: n,
				href: t
			}, r.querySelector(i) === null && (t = r.createElement("link"), Pd(t, "link", e), xt(t), r.head.appendChild(t)));
		}
	}
	function Sf(e) {
		_f.D(e), xf("dns-prefetch", e, null);
	}
	function Cf(e, t) {
		_f.C(e, t), xf("preconnect", e, t);
	}
	function wf(e, t, n) {
		_f.L(e, t, n);
		var r = bf;
		if (r && e && t) {
			var i = "link[rel=\"preload\"][as=\"" + Bt(t) + "\"]";
			t === "image" && n && n.imageSrcSet ? (i += "[imagesrcset=\"" + Bt(n.imageSrcSet) + "\"]", typeof n.imageSizes == "string" && (i += "[imagesizes=\"" + Bt(n.imageSizes) + "\"]")) : i += "[href=\"" + Bt(e) + "\"]";
			var a = i;
			switch (t) {
				case "style":
					a = Af(e);
					break;
				case "script": a = Pf(e);
			}
			mf.has(a) || (e = h({
				rel: "preload",
				href: t === "image" && n && n.imageSrcSet ? void 0 : e,
				as: t
			}, n), mf.set(a, e), r.querySelector(i) !== null || t === "style" && r.querySelector(jf(a)) || t === "script" && r.querySelector(Ff(a)) || (t = r.createElement("link"), Pd(t, "link", e), xt(t), r.head.appendChild(t)));
		}
	}
	function Tf(e, t) {
		_f.m(e, t);
		var n = bf;
		if (n && e) {
			var r = t && typeof t.as == "string" ? t.as : "script", i = "link[rel=\"modulepreload\"][as=\"" + Bt(r) + "\"][href=\"" + Bt(e) + "\"]", a = i;
			switch (r) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": a = Pf(e);
			}
			if (!mf.has(a) && (e = h({
				rel: "modulepreload",
				href: e
			}, t), mf.set(a, e), n.querySelector(i) === null)) {
				switch (r) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (n.querySelector(Ff(a))) return;
				}
				r = n.createElement("link"), Pd(r, "link", e), xt(r), n.head.appendChild(r);
			}
		}
	}
	function Ef(e, t, n) {
		_f.S(e, t, n);
		var r = bf;
		if (r && e) {
			var i = bt(r).hoistableStyles, a = Af(e);
			t ||= "default";
			var o = i.get(a);
			if (!o) {
				var s = {
					loading: 0,
					preload: null
				};
				if (o = r.querySelector(jf(a))) s.loading = 5;
				else {
					e = h({
						rel: "stylesheet",
						href: e,
						"data-precedence": t
					}, n), (n = mf.get(a)) && Rf(e, n);
					var c = o = r.createElement("link");
					xt(c), Pd(c, "link", e), c._p = new Promise(function(e, t) {
						c.onload = e, c.onerror = t;
					}), c.addEventListener("load", function() {
						s.loading |= 1;
					}), c.addEventListener("error", function() {
						s.loading |= 2;
					}), s.loading |= 4, Lf(o, t, r);
				}
				o = {
					type: "stylesheet",
					instance: o,
					count: 1,
					state: s
				}, i.set(a, o);
			}
		}
	}
	function Df(e, t) {
		_f.X(e, t);
		var n = bf;
		if (n && e) {
			var r = bt(n).hoistableScripts, i = Pf(e), a = r.get(i);
			a || (a = n.querySelector(Ff(i)), a || (e = h({
				src: e,
				async: !0
			}, t), (t = mf.get(i)) && zf(e, t), a = n.createElement("script"), xt(a), Pd(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Of(e, t) {
		_f.M(e, t);
		var n = bf;
		if (n && e) {
			var r = bt(n).hoistableScripts, i = Pf(e), a = r.get(i);
			a || (a = n.querySelector(Ff(i)), a || (e = h({
				src: e,
				async: !0,
				type: "module"
			}, t), (t = mf.get(i)) && zf(e, t), a = n.createElement("script"), xt(a), Pd(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function kf(e, t, n, r) {
		var a = (a = me.current) ? gf(a) : null;
		if (!a) throw Error(i(446));
		switch (e) {
			case "meta":
			case "title": return null;
			case "style": return typeof n.precedence == "string" && typeof n.href == "string" ? (t = Af(n.href), n = bt(a).hoistableStyles, r = n.get(t), r || (r = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, n.set(t, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if (n.rel === "stylesheet" && typeof n.href == "string" && typeof n.precedence == "string") {
					e = Af(n.href);
					var o = bt(a).hoistableStyles, s = o.get(e);
					if (s || (a = a.ownerDocument || a, s = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, o.set(e, s), (o = a.querySelector(jf(e))) && !o._p && (s.instance = o, s.state.loading = 5), mf.has(e) || (n = {
						rel: "preload",
						as: "style",
						href: n.href,
						crossOrigin: n.crossOrigin,
						integrity: n.integrity,
						media: n.media,
						hrefLang: n.hrefLang,
						referrerPolicy: n.referrerPolicy
					}, mf.set(e, n), o || Nf(a, e, n, s.state))), t && r === null) throw Error(i(528, ""));
					return s;
				}
				if (t && r !== null) throw Error(i(529, ""));
				return null;
			case "script": return t = n.async, n = n.src, typeof n == "string" && t && typeof t != "function" && typeof t != "symbol" ? (t = Pf(n), n = bt(a).hoistableScripts, r = n.get(t), r || (r = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, n.set(t, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(i(444, e));
		}
	}
	function Af(e) {
		return "href=\"" + Bt(e) + "\"";
	}
	function jf(e) {
		return "link[rel=\"stylesheet\"][" + e + "]";
	}
	function Mf(e) {
		return h({}, e, {
			"data-precedence": e.precedence,
			precedence: null
		});
	}
	function Nf(e, t, n, r) {
		e.querySelector("link[rel=\"preload\"][as=\"style\"][" + t + "]") ? r.loading = 1 : (t = e.createElement("link"), r.preload = t, t.addEventListener("load", function() {
			return r.loading |= 1;
		}), t.addEventListener("error", function() {
			return r.loading |= 2;
		}), Pd(t, "link", n), xt(t), e.head.appendChild(t));
	}
	function Pf(e) {
		return "[src=\"" + Bt(e) + "\"]";
	}
	function Ff(e) {
		return "script[async]" + e;
	}
	function If(e, t, n) {
		if (t.count++, t.instance === null) switch (t.type) {
			case "style":
				var r = e.querySelector("style[data-href~=\"" + Bt(n.href) + "\"]");
				if (r) return t.instance = r, xt(r), r;
				var a = h({}, n, {
					"data-href": n.href,
					"data-precedence": n.precedence,
					href: null,
					precedence: null
				});
				return r = (e.ownerDocument || e).createElement("style"), xt(r), Pd(r, "style", a), Lf(r, n.precedence, e), t.instance = r;
			case "stylesheet":
				a = Af(n.href);
				var o = e.querySelector(jf(a));
				if (o) return t.state.loading |= 4, t.instance = o, xt(o), o;
				r = Mf(n), (a = mf.get(a)) && Rf(r, a), o = (e.ownerDocument || e).createElement("link"), xt(o);
				var s = o;
				return s._p = new Promise(function(e, t) {
					s.onload = e, s.onerror = t;
				}), Pd(o, "link", r), t.state.loading |= 4, Lf(o, n.precedence, e), t.instance = o;
			case "script": return o = Pf(n.src), (a = e.querySelector(Ff(o))) ? (t.instance = a, xt(a), a) : (r = n, (a = mf.get(o)) && (r = h({}, n), zf(r, a)), e = e.ownerDocument || e, a = e.createElement("script"), xt(a), Pd(a, "link", r), e.head.appendChild(a), t.instance = a);
			case "void": return null;
			default: throw Error(i(443, t.type));
		}
		else t.type === "stylesheet" && !(t.state.loading & 4) && (r = t.instance, t.state.loading |= 4, Lf(r, n.precedence, e));
		return t.instance;
	}
	function Lf(e, t, n) {
		for (var r = n.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), i = r.length ? r[r.length - 1] : null, a = i, o = 0; o < r.length; o++) {
			var s = r[o];
			if (s.dataset.precedence === t) a = s;
			else if (a !== i) break;
		}
		a ? a.parentNode.insertBefore(e, a.nextSibling) : (t = n.nodeType === 9 ? n.head : n, t.insertBefore(e, t.firstChild));
	}
	function Rf(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.title ??= t.title;
	}
	function zf(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.integrity ??= t.integrity;
	}
	var Bf = null;
	function Vf(e, t, n) {
		if (Bf === null) {
			var r = /* @__PURE__ */ new Map(), i = Bf = /* @__PURE__ */ new Map();
			i.set(n, r);
		} else i = Bf, r = i.get(n), r || (r = /* @__PURE__ */ new Map(), i.set(n, r));
		if (r.has(e)) return r;
		for (r.set(e, null), n = n.getElementsByTagName(e), i = 0; i < n.length; i++) {
			var a = n[i];
			if (!(a[ht] || a[I] || e === "link" && a.getAttribute("rel") === "stylesheet") && a.namespaceURI !== "http://www.w3.org/2000/svg") {
				var o = a.getAttribute(t) || "";
				o = e + o;
				var s = r.get(o);
				s ? s.push(a) : r.set(o, [a]);
			}
		}
		return r;
	}
	function Hf(e, t, n) {
		e = e.ownerDocument || e, e.head.insertBefore(n, t === "title" ? e.querySelector("head > title") : null);
	}
	function Uf(e, t, n) {
		if (n === 1 || t.itemProp != null) return !1;
		switch (e) {
			case "meta":
			case "title": return !0;
			case "style":
				if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "") break;
				return !0;
			case "link":
				if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError) break;
				switch (t.rel) {
					case "stylesheet": return e = t.disabled, typeof t.precedence == "string" && e == null;
					default: return !0;
				}
			case "script": if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string") return !0;
		}
		return !1;
	}
	function Wf(e) {
		return !(e.type === "stylesheet" && !(e.state.loading & 3));
	}
	function Gf(e, t, n, r) {
		if (n.type === "stylesheet" && (typeof r.media != "string" || !1 !== matchMedia(r.media).matches) && !(n.state.loading & 4)) {
			if (n.instance === null) {
				var i = Af(r.href), a = t.querySelector(jf(i));
				if (a) {
					t = a._p, typeof t == "object" && t && typeof t.then == "function" && (e.count++, e = Jf.bind(e), t.then(e, e)), n.state.loading |= 4, n.instance = a, xt(a);
					return;
				}
				a = t.ownerDocument || t, r = Mf(r), (i = mf.get(i)) && Rf(r, i), a = a.createElement("link"), xt(a);
				var o = a;
				o._p = new Promise(function(e, t) {
					o.onload = e, o.onerror = t;
				}), Pd(a, "link", r), n.instance = a;
			}
			e.stylesheets === null && (e.stylesheets = /* @__PURE__ */ new Map()), e.stylesheets.set(n, t), (t = n.state.preload) && !(n.state.loading & 3) && (e.count++, n = Jf.bind(e), t.addEventListener("load", n), t.addEventListener("error", n));
		}
	}
	var Kf = 0;
	function qf(e, t) {
		return e.stylesheets && e.count === 0 && Xf(e, e.stylesheets), 0 < e.count || 0 < e.imgCount ? function(n) {
			var r = setTimeout(function() {
				if (e.stylesheets && Xf(e, e.stylesheets), e.unsuspend) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, 6e4 + t);
			0 < e.imgBytes && Kf === 0 && (Kf = 62500 * Ld());
			var i = setTimeout(function() {
				if (e.waitingForImages = !1, e.count === 0 && (e.stylesheets && Xf(e, e.stylesheets), e.unsuspend)) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, (e.imgBytes > Kf ? 50 : 800) + t);
			return e.unsuspend = n, function() {
				e.unsuspend = null, clearTimeout(r), clearTimeout(i);
			};
		} : null;
	}
	function Jf() {
		if (this.count--, this.count === 0 && (this.imgCount === 0 || !this.waitingForImages)) {
			if (this.stylesheets) Xf(this, this.stylesheets);
			else if (this.unsuspend) {
				var e = this.unsuspend;
				this.unsuspend = null, e();
			}
		}
	}
	var Yf = null;
	function Xf(e, t) {
		e.stylesheets = null, e.unsuspend !== null && (e.count++, Yf = /* @__PURE__ */ new Map(), t.forEach(Zf, e), Yf = null, Jf.call(e));
	}
	function Zf(e, t) {
		if (!(t.state.loading & 4)) {
			var n = Yf.get(e);
			if (n) var r = n.get(null);
			else {
				n = /* @__PURE__ */ new Map(), Yf.set(e, n);
				for (var i = e.querySelectorAll("link[data-precedence],style[data-precedence]"), a = 0; a < i.length; a++) {
					var o = i[a];
					(o.nodeName === "LINK" || o.getAttribute("media") !== "not all") && (n.set(o.dataset.precedence, o), r = o);
				}
				r && n.set(null, r);
			}
			i = t.instance, o = i.getAttribute("data-precedence"), a = n.get(o) || r, a === r && n.set(null, i), n.set(o, i), this.count++, r = Jf.bind(this), i.addEventListener("load", r), i.addEventListener("error", r), a ? a.parentNode.insertBefore(i, a.nextSibling) : (e = e.nodeType === 9 ? e.head : e, e.insertBefore(i, e.firstChild)), t.state.loading |= 4;
		}
	}
	var Qf = {
		$$typeof: C,
		Provider: null,
		Consumer: null,
		_currentValue: ce,
		_currentValue2: ce,
		_threadCount: 0
	};
	function $f(e, t, n, r, i, a, o, s, c) {
		this.tag = 1, this.containerInfo = e, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = Qe(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = Qe(0), this.hiddenUpdates = Qe(null), this.identifierPrefix = r, this.onUncaughtError = i, this.onCaughtError = a, this.onRecoverableError = o, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = c, this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function ep(e, t, n, r, i, a, o, s, c, l, u, d) {
		return e = new $f(e, t, n, o, c, l, u, d, s), t = 1, !0 === a && (t |= 24), a = ui(3, null, null, t), e.current = a, a.stateNode = e, t = sa(), t.refCount++, e.pooledCache = t, t.refCount++, a.memoizedState = {
			element: r,
			isDehydrated: n,
			cache: t
		}, Ba(a), e;
	}
	function tp(e) {
		return e ? (e = ci, e) : ci;
	}
	function np(e, t, n, r, i, a) {
		i = tp(i), r.context === null ? r.context = i : r.pendingContext = i, r = Ha(t), r.payload = { element: n }, a = a === void 0 ? null : a, a !== null && (r.callback = a), n = Ua(e, r, t), n !== null && (hu(n, e, t), Wa(n, e, t));
	}
	function rp(e, t) {
		if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
			var n = e.retryLane;
			e.retryLane = n !== 0 && n < t ? n : t;
		}
	}
	function ip(e, t) {
		rp(e, t), (e = e.alternate) && rp(e, t);
	}
	function ap(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = ai(e, 67108864);
			t !== null && hu(t, e, 67108864), ip(e, 67108864);
		}
	}
	function op(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = pu();
			t = it(t);
			var n = ai(e, t);
			n !== null && hu(n, e, t), ip(e, t);
		}
	}
	var sp = !0;
	function cp(e, t, n, r) {
		var i = O.T;
		O.T = null;
		var a = k.p;
		try {
			k.p = 2, up(e, t, n, r);
		} finally {
			k.p = a, O.T = i;
		}
	}
	function lp(e, t, n, r) {
		var i = O.T;
		O.T = null;
		var a = k.p;
		try {
			k.p = 8, up(e, t, n, r);
		} finally {
			k.p = a, O.T = i;
		}
	}
	function up(e, t, n, r) {
		if (sp) {
			var i = dp(r);
			if (i === null) wd(e, t, r, fp, n), Cp(e, r);
			else if (Tp(i, e, t, n, r)) r.stopPropagation();
			else if (Cp(e, r), t & 4 && -1 < Sp.indexOf(e)) {
				for (; i !== null;) {
					var a = vt(i);
					if (a !== null) switch (a.tag) {
						case 3:
							if (a = a.stateNode, a.current.memoizedState.isDehydrated) {
								var o = qe(a.pendingLanes);
								if (o !== 0) {
									var s = a;
									for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
										var c = 1 << 31 - Be(o);
										s.entanglements[1] |= c, o &= ~c;
									}
									rd(a), !(K & 6) && (tu = F() + 500, id(0, !1));
								}
							}
							break;
						case 31:
						case 13: s = ai(a, 2), s !== null && hu(s, a, 2), bu(), ip(a, 2);
					}
					if (a = dp(r), a === null && wd(e, t, r, fp, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else wd(e, t, r, null, n);
		}
	}
	function dp(e) {
		return e = rn(e), pp(e);
	}
	var fp = null;
	function pp(e) {
		if (fp = null, e = _t(e), e !== null) {
			var t = o(e);
			if (t === null) e = null;
			else {
				var n = t.tag;
				if (n === 13) {
					if (e = s(t), e !== null) return e;
					e = null;
				} else if (n === 31) {
					if (e = c(t), e !== null) return e;
					e = null;
				} else if (n === 3) {
					if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
					e = null;
				} else t !== e && (e = null);
			}
		}
		return fp = e, null;
	}
	function mp(e) {
		switch (e) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "resize":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (ke()) {
				case Ae: return 2;
				case je: return 8;
				case Me:
				case Ne: return 32;
				case Pe: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var hp = !1, gp = null, _p = null, vp = null, yp = /* @__PURE__ */ new Map(), bp = /* @__PURE__ */ new Map(), xp = [], Sp = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function Cp(e, t) {
		switch (e) {
			case "focusin":
			case "focusout":
				gp = null;
				break;
			case "dragenter":
			case "dragleave":
				_p = null;
				break;
			case "mouseover":
			case "mouseout":
				vp = null;
				break;
			case "pointerover":
			case "pointerout":
				yp.delete(t.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": bp.delete(t.pointerId);
		}
	}
	function wp(e, t, n, r, i, a) {
		return e === null || e.nativeEvent !== a ? (e = {
			blockedOn: t,
			domEventName: n,
			eventSystemFlags: r,
			nativeEvent: a,
			targetContainers: [i]
		}, t !== null && (t = vt(t), t !== null && ap(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e);
	}
	function Tp(e, t, n, r, i) {
		switch (t) {
			case "focusin": return gp = wp(gp, e, t, n, r, i), !0;
			case "dragenter": return _p = wp(_p, e, t, n, r, i), !0;
			case "mouseover": return vp = wp(vp, e, t, n, r, i), !0;
			case "pointerover":
				var a = i.pointerId;
				return yp.set(a, wp(yp.get(a) || null, e, t, n, r, i)), !0;
			case "gotpointercapture": return a = i.pointerId, bp.set(a, wp(bp.get(a) || null, e, t, n, r, i)), !0;
		}
		return !1;
	}
	function Ep(e) {
		var t = _t(e.target);
		if (t !== null) {
			var n = o(t);
			if (n !== null) {
				if (t = n.tag, t === 13) {
					if (t = s(n), t !== null) {
						e.blockedOn = t, st(e.priority, function() {
							op(n);
						});
						return;
					}
				} else if (t === 31) {
					if (t = c(n), t !== null) {
						e.blockedOn = t, st(e.priority, function() {
							op(n);
						});
						return;
					}
				} else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
					e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
					return;
				}
			}
		}
		e.blockedOn = null;
	}
	function Dp(e) {
		if (e.blockedOn !== null) return !1;
		for (var t = e.targetContainers; 0 < t.length;) {
			var n = dp(e.nativeEvent);
			if (n === null) {
				n = e.nativeEvent;
				var r = new n.constructor(n.type, n);
				nn = r, n.target.dispatchEvent(r), nn = null;
			} else return t = vt(n), t !== null && ap(t), e.blockedOn = n, !1;
			t.shift();
		}
		return !0;
	}
	function Op(e, t, n) {
		Dp(e) && n.delete(t);
	}
	function kp() {
		hp = !1, gp !== null && Dp(gp) && (gp = null), _p !== null && Dp(_p) && (_p = null), vp !== null && Dp(vp) && (vp = null), yp.forEach(Op), bp.forEach(Op);
	}
	function Ap(e, n) {
		e.blockedOn === n && (e.blockedOn = null, hp || (hp = !0, t.unstable_scheduleCallback(t.unstable_NormalPriority, kp)));
	}
	var jp = null;
	function Mp(e) {
		jp !== e && (jp = e, t.unstable_scheduleCallback(t.unstable_NormalPriority, function() {
			jp === e && (jp = null);
			for (var t = 0; t < e.length; t += 3) {
				var n = e[t], r = e[t + 1], i = e[t + 2];
				if (typeof r != "function") {
					if (pp(r || n) === null) continue;
					break;
				}
				var a = vt(n);
				a !== null && (e.splice(t, 3), t -= 3, ws(a, {
					pending: !0,
					data: i,
					method: n.method,
					action: r
				}, r, i));
			}
		}));
	}
	function Np(e) {
		function t(t) {
			return Ap(t, e);
		}
		gp !== null && Ap(gp, e), _p !== null && Ap(_p, e), vp !== null && Ap(vp, e), yp.forEach(t), bp.forEach(t);
		for (var n = 0; n < xp.length; n++) {
			var r = xp[n];
			r.blockedOn === e && (r.blockedOn = null);
		}
		for (; 0 < xp.length && (n = xp[0], n.blockedOn === null);) Ep(n), n.blockedOn === null && xp.shift();
		if (n = (e.ownerDocument || e).$$reactFormReplay, n != null) for (r = 0; r < n.length; r += 3) {
			var i = n[r], a = n[r + 1], o = i[lt] || null;
			if (typeof a == "function") o || Mp(n);
			else if (o) {
				var s = null;
				if (a && a.hasAttribute("formAction")) {
					if (i = a, o = a[lt] || null) s = o.formAction;
					else if (pp(i) !== null) continue;
				} else s = o.action;
				typeof s == "function" ? n[r + 1] = s : (n.splice(r, 3), r -= 3), Mp(n);
			}
		}
	}
	function Pp() {
		function e(e) {
			e.canIntercept && e.info === "react-transition" && e.intercept({
				handler: function() {
					return new Promise(function(e) {
						return i = e;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function t() {
			i !== null && (i(), i = null), r || setTimeout(n, 20);
		}
		function n() {
			if (!r && !navigation.transition) {
				var e = navigation.currentEntry;
				e && e.url != null && navigation.navigate(e.url, {
					state: e.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if (typeof navigation == "object") {
			var r = !1, i = null;
			return navigation.addEventListener("navigate", e), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(n, 100), function() {
				r = !0, navigation.removeEventListener("navigate", e), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), i !== null && (i(), i = null);
			};
		}
	}
	function Fp(e) {
		this._internalRoot = e;
	}
	Ip.prototype.render = Fp.prototype.render = function(e) {
		var t = this._internalRoot;
		if (t === null) throw Error(i(409));
		var n = t.current;
		np(n, pu(), e, t, null, null);
	}, Ip.prototype.unmount = Fp.prototype.unmount = function() {
		var e = this._internalRoot;
		if (e !== null) {
			this._internalRoot = null;
			var t = e.containerInfo;
			np(e.current, 2, null, e, null, null), bu(), t[ut] = null;
		}
	};
	function Ip(e) {
		this._internalRoot = e;
	}
	Ip.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = ot();
			e = {
				blockedOn: null,
				target: e,
				priority: t
			};
			for (var n = 0; n < xp.length && t !== 0 && t < xp[n].priority; n++);
			xp.splice(n, 0, e), n === 0 && Ep(e);
		}
	};
	var Lp = n.version;
	if (Lp !== "19.2.9") throw Error(i(527, Lp, "19.2.9"));
	k.findDOMNode = function(e) {
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(i(188)) : (e = Object.keys(e).join(","), Error(i(268, e)));
		return e = d(t), e = e === null ? null : p(e), e = e === null ? null : e.stateNode, e;
	};
	var Rp = {
		bundleType: 0,
		version: "19.2.9",
		rendererPackageName: "react-dom",
		currentDispatcherRef: O,
		reconcilerVersion: "19.2.9"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var zp = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!zp.isDisabled && zp.supportsFiber) try {
			Le = zp.inject(Rp), Re = zp;
		} catch {}
	}
	e.createRoot = function(e, t) {
		if (!a(e)) throw Error(i(299));
		var n = !1, r = "", o = qs, s = Js, c = Ys;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onUncaughtError !== void 0 && (o = t.onUncaughtError), t.onCaughtError !== void 0 && (s = t.onCaughtError), t.onRecoverableError !== void 0 && (c = t.onRecoverableError)), t = ep(e, 1, !1, null, null, n, r, null, o, s, c, Pp), e[ut] = t.current, Sd(e), new Fp(t);
	};
})), g = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = h();
})), _ = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.fragment");
	function r(e, n, r) {
		var i = null;
		if (r !== void 0 && (i = "" + r), n.key !== void 0 && (i = "" + n.key), "key" in n) for (var a in r = {}, n) a !== "key" && (r[a] = n[a]);
		else r = n;
		return n = r.ref, {
			$$typeof: t,
			type: e,
			key: i,
			ref: n === void 0 ? null : n,
			props: r
		};
	}
	e.Fragment = n, e.jsx = r, e.jsxs = r;
})), v = /* @__PURE__ */ o(((e, t) => {
	t.exports = _();
})), y = /* @__PURE__ */ c(m(), 1), b = g(), x = /* @__PURE__ */ c(u(), 1), S = v(), C = (0, x.createContext)(null), w = C.Provider;
function ee() {
	return (0, x.useContext)(C);
}
function te(e) {
	let t = ee(), n = (0, x.useRef)(null);
	return (0, x.useLayoutEffect)(() => {
		if (e && n.current) return t?.protect(e, n.current);
	}, [t, e]), n;
}
function T({ act: e, value: t, task: n, scope: r, popup: i, children: a, ...o }) {
	let s = ee(), c = te(i);
	return /* @__PURE__ */ (0, S.jsx)("button", {
		type: "button",
		...o,
		ref: c,
		"data-act": e,
		"data-value": t,
		"data-id": n,
		"data-scope": r,
		onClick: (t) => {
			t.stopPropagation(), s?.action(e, t.currentTarget);
		},
		children: a
	});
}
function E({ html: e, className: t, body: n = !1, editTask: r }) {
	let i = ee(), a = (0, x.useRef)(null), o = (0, x.useMemo)(() => ({ __html: e }), [e]);
	return (0, x.useLayoutEffect)(() => {
		let e = a.current;
		if (!e || !i) return;
		let t = new AbortController(), r = n ? [] : [...e.querySelectorAll(".popover, [aria-haspopup]")].map((e) => i.protect("menu", e));
		return e.addEventListener("input", (e) => {
			(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) && i.input(e.target);
		}, { signal: t.signal }), () => {
			t.abort();
			for (let e of r) e();
		};
	}, [
		i,
		e,
		n
	]), /* @__PURE__ */ (0, S.jsx)("div", {
		ref: a,
		className: t,
		dangerouslySetInnerHTML: o,
		onDoubleClick: (e) => {
			r && e.target instanceof Element && !e.target.closest("[data-act], label") && (e.stopPropagation(), window.getSelection()?.removeAllRanges(), i?.edit(r));
		},
		onClick: (e) => {
			if (!(e.target instanceof Element)) return;
			let t = e.target.closest("[data-act]");
			if (!t || !e.currentTarget.contains(t) || t.matches(":disabled")) return;
			let r = t.dataset.act;
			!r || n && r !== "link" && r !== "box" || (e.stopPropagation(), r === "link" && e.preventDefault(), i?.action(r, t));
		}
	});
}
// src/core/task-text.ts
var ne = /^([ \t]*)([-+*]|\d+[.)])(\s+)(?:\[([ xX])\](?:\s+|$))?(.*)$/, re = (e) => {
	let t = ne.exec(e.endsWith("\r") ? e.slice(0, -1) : e);
	return t ? {
		indent: t[1],
		marker: t[2],
		gap: t[3],
		tick: t[4],
		body: t[5]
	} : void 0;
}, ie = (e) => /^\s*```/.test(e), ae = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
};
function D(e) {
	return e.replace(/[&<>"']/g, (e) => ae[e]);
}
function oe(e) {
	let t = [], n = /* @__PURE__ */ new Map(), r = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;
	for (let t = r.exec(e); t; t = r.exec(e)) /^(https?:\/\/|mailto:)/i.test(t[2]) && n.set(t.index, [
		t[0],
		t[1],
		t[2]
	]);
	for (let r = 0; r < e.length;) {
		let i = e.slice(r), a = /^`([^`\n]+)`/.exec(i);
		if (a) {
			t.push(`<code>${D(a[1])}</code>`), r += a[0].length;
			continue;
		}
		let o = n.get(r);
		if (o) {
			t.push(`<a data-act="link" data-href="${D(o[2])}">${oe(o[1])}</a>`), r += o[0].length;
			continue;
		}
		let s = !1;
		for (let [n, a] of [
			["**", "strong"],
			["__", "strong"],
			["~~", "del"],
			["*", "em"],
			["_", "em"]
		]) {
			if (!i.startsWith(n)) continue;
			let o = e.indexOf(n, r + n.length);
			if (o <= r + n.length) continue;
			let c = e.slice(r + n.length, o);
			if (!(c.includes("\n") || c.replace(/`[^`\n]+`/g, "").includes(n[0])) && (n.length !== 1 || !/[*\w]/.test(e[r - 1] ?? "") && !/\w/.test(e[o + 1] ?? ""))) {
				t.push(`<${a}>${oe(c)}</${a}>`), r = o + n.length, s = !0;
				break;
			}
		}
		s || (t.push(D(e[r])), r++);
	}
	return t.join("");
}
function se(e) {
	let t = e.replace(/\r\n?/g, "\n").split("\n"), n = [], r, i;
	for (let e of t) {
		if (ie(e)) {
			i = void 0, r ? r = void 0 : (r = {
				kind: "code",
				lines: []
			}, n.push(r));
			continue;
		}
		if (r) {
			r.lines.push(e);
			continue;
		}
		if (!e.trim()) {
			i = void 0;
			continue;
		}
		let t = /^#{1,6}\s+(.*)$/.exec(e), a = /^\s*>\s?(.*)$/.exec(e);
		if (t || a) {
			n.push(t ? {
				kind: "heading",
				text: t[1]
			} : {
				kind: "quote",
				text: a?.[1] ?? ""
			}), i = void 0;
			continue;
		}
		let o = re(e);
		if (o) {
			let e = /^\d/.test(o.marker);
			(i?.kind !== "list" || i.ordered !== e) && (i = {
				kind: "list",
				ordered: e,
				items: []
			}, n.push(i)), i.items.push(o);
		} else i?.kind !== "paragraph" && (i = {
			kind: "paragraph",
			lines: []
		}, n.push(i)), i.lines.push(e.trim());
	}
	return n;
}
function O(e) {
	let t = e.split("\n").find((e) => e.trim())?.trim() ?? "", n = /^(\S+)\s+/.exec(t);
	if (n) {
		let e = n[1], r = e === "-" || e === "*" || e === "+";
		(r || e === ">" || /^#{1,6}$/.test(e) || /^\d+[.)]$/.test(e)) && (t = t.slice(n[0].length), r && (t = t.replace(/^\[[ xX]\]\s+/, "")));
	}
	let r = t.replace(/[*_`~]/g, "").trim();
	return r.length <= 60 ? r : r.substring(0, 57) + "...";
}
function k(e) {
	let t = se(e).flatMap((e) => e.kind === "list" ? e.items.filter((e) => e.tick !== void 0) : []);
	return {
		done: t.filter((e) => e.tick !== " ").length,
		total: t.length
	};
}
function ce(e, t = {}) {
	let n = 0;
	return se(e).map((e) => {
		switch (e.kind) {
			case "paragraph": return `<p>${e.lines.map(oe).join("<br>")}</p>`;
			case "code": return `<pre><code>${D(e.lines.join("\n"))}</code></pre>`;
			case "heading": return `<h4>${oe(e.text)}</h4>`;
			case "quote": return `<blockquote>${oe(e.text)}</blockquote>`;
			case "list": {
				let r = e.ordered ? "ol" : "ul";
				return `<${r}>${e.items.map((e) => {
					let r = Math.min(Math.floor(e.indent.replace(/\t/g, "  ").length / 2), 3);
					if (e.tick === void 0) return `<li class="depth-${r}">${oe(e.body)}</li>`;
					let i = e.tick !== " ", a = `type="checkbox" data-act="box" data-box="${n++}"${t.boxId ? ` data-id="${D(t.boxId)}"` : ""}${i ? " checked" : ""}${t.readOnly ? " disabled" : ""}`;
					return `<li class="task depth-${r}${i ? " ticked" : ""}"><label><input ${a}><span>${oe(e.body)}</span></label></li>`;
				}).join("")}</${r}>`;
			}
		}
	}).join("");
}
function le(e, t) {
	let n = !1, r = 0;
	return e.split("\n").map((e) => {
		if (ie(e)) return n = !n, e;
		let i = n ? void 0 : re(e);
		if (!i || i.tick === void 0 || r++ !== t) return e;
		let a = i.indent.length + i.marker.length + i.gap.length + 1;
		return e.slice(0, a) + (i.tick === " " ? "x" : " ") + e.slice(a + 1);
	}).join("\n");
}
function ue(e, t, n, [r, i, a]) {
	let o = t + r.length;
	return {
		text: e.slice(0, t) + r + i + a + e.slice(n),
		selectionStart: o,
		selectionEnd: o + i.length
	};
}
function de(e, t, n) {
	if (!Number.isInteger(t) || t < 0 || t > e.length) return null;
	let r = Math.max(e.lastIndexOf("\n", t - 1), e.lastIndexOf("\r", t - 1)) + 1, i = re(e.slice(r, t));
	if (!i) return null;
	let a = e.slice(t);
	if (n === "[") return i.body || i.tick !== void 0 || /^ ?\]/.test(a) ? null : ue(e, t, t + (/^[ \t]*/.exec(a)?.[0].length ?? 0), [
		"[ ] ",
		"",
		""
	]);
	if (a.split(/[\r\n]/, 1)[0].trim()) return null;
	if (!i.body.trim()) return ue(e, r, t, [
		"",
		"",
		""
	]);
	let o = /^(\d+)([.)])$/.exec(i.marker), s = o ? String(Number(o[1]) + 1) + o[2] : i.marker;
	return ue(e, t, t, [
		"\n" + i.indent + s + i.gap + (i.tick === void 0 ? "" : "[ ] "),
		"",
		""
	]);
}
var fe = [
	{
		id: "heading",
		kind: "block",
		before: "# ",
		keywords: [
			"heading",
			"title",
			"h1"
		]
	},
	{
		id: "bullet",
		kind: "block",
		before: "- ",
		keywords: [
			"bullet list",
			"bullet",
			"ul",
			"unordered",
			"list"
		]
	},
	{
		id: "number",
		kind: "block",
		before: "1. ",
		keywords: [
			"numbered list",
			"numbered",
			"ol",
			"ordered",
			"list"
		]
	},
	{
		id: "todo",
		kind: "block",
		before: "- [ ] ",
		keywords: [
			"checklist",
			"task",
			"checkbox",
			"todo",
			"box"
		]
	},
	{
		id: "quote",
		kind: "block",
		before: "> ",
		keywords: ["quote", "blockquote"]
	},
	{
		id: "codeblock",
		kind: "fence",
		before: "```",
		keywords: [
			"code block",
			"code",
			"block",
			"fence",
			"snippet",
			"pre"
		]
	},
	{
		id: "bold",
		kind: "inline",
		before: "**",
		after: "**",
		sample: "bold",
		keywords: ["bold", "strong"]
	},
	{
		id: "italic",
		kind: "inline",
		before: "*",
		after: "*",
		sample: "italic",
		keywords: [
			"italic",
			"emphasis",
			"em"
		]
	},
	{
		id: "strike",
		kind: "inline",
		before: "~~",
		after: "~~",
		sample: "text",
		keywords: [
			"strikethrough",
			"del",
			"cross"
		]
	},
	{
		id: "code",
		kind: "inline",
		before: "`",
		after: "`",
		sample: "code",
		keywords: [
			"inline code",
			"inline",
			"code",
			"mono"
		]
	},
	{
		id: "link",
		kind: "inline",
		before: "[",
		after: "](https://)",
		sample: "text",
		keywords: [
			"link",
			"url",
			"href"
		]
	}
];
function A(e, t) {
	if (!Number.isInteger(t) || t < 0 || t > e.length) return null;
	let n = /(?:^|\s)\/([a-z\d]{0,20})$/i.exec(e.slice(0, t));
	return n ? {
		start: t - n[1].length - 1,
		query: n[1]
	} : null;
}
function j(e) {
	let t = e.toLocaleLowerCase("en-US");
	return fe.map((e, n) => {
		let r = e.keywords;
		return {
			command: e,
			order: n,
			rank: r.some((e) => e.startsWith(t)) ? 0 : r.some((e) => e.includes(t)) ? 1 : 2
		};
	}).filter((e) => e.rank < 2).sort((e, t) => e.rank - t.rank || e.order - t.order).map((e) => e.command);
}
function pe(e) {
	let t = /^\s*/.exec(e)?.[0] ?? "", n = e.slice(t.length), r = /^#{1,6}\s+/.exec(n);
	if (r) return t + n.slice(r[0].length);
	let i = /^>\s?/.exec(n);
	if (i) return t + n.slice(i[0].length);
	let a = re(e);
	return a ? a.indent + a.body : e;
}
function me(e, t, n, r) {
	if (r.kind === "block") {
		let i = Math.max(e.lastIndexOf("\n", t.start - 1), e.lastIndexOf("\r", t.start - 1)) + 1, a = pe(e.slice(i, t.start)), o = /^\s*/.exec(a)?.[0] ?? "";
		return ue(e, i, n, [
			o + r.before + a.slice(o.length),
			"",
			""
		]);
	}
	if (r.kind === "inline") return ue(e, t.start, n, [
		r.before,
		r.sample ?? "",
		r.after ?? ""
	]);
	let i = t.start > 0 && !/[\r\n]/.test(e[t.start - 1]) ? "\n" : "", a = n < e.length && !/[\r\n]/.test(e[n]) ? "\n" : "";
	return ue(e, t.start, n, [
		i + r.before + "\n",
		"",
		"\n" + r.before + a
	]);
}
// src/ui/icons.ts
var he = {
	plus: "<rect x=\"3.5\" y=\"3.5\" width=\"17\" height=\"17\" rx=\"4\"/><path d=\"M12 8v8m-4-4h8\"/>",
	close: "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><path d=\"m9 9 6 6m0-6-6 6\"/>",
	filter: "<path d=\"M4 6h16M7 12h10M10 18h4\"/>",
	search: "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15.5 15.5 4 4\"/>",
	check: "<path d=\"m5 12 4 4L19 6\"/>",
	circleCheck: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"m7.5 12 3 3 6-6\"/>",
	grip: "<path d=\"M8 5h.01M16 5h.01M8 12h.01M16 12h.01M8 19h.01M16 19h.01\" stroke-width=\"3\"/>",
	up: "<path d=\"m6 12 6-6 6 6m-12 6 6-6 6 6\"/>",
	down: "<path d=\"m6 6 6 6 6-6m-12 6 6 6 6-6\"/>",
	more: "<path d=\"m12 3 1.5 1.5L12 6l-1.5-1.5Zm0 7.5 1.5 1.5-1.5 1.5-1.5-1.5Zm0 7.5 1.5 1.5L12 21l-1.5-1.5Z\"/>",
	chevron: "<path d=\"m7 10 5 5 5-5\"/>",
	folder: "<path d=\"M3.5 7.5h6l2 2h9v8.8a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7z\"/><path d=\"M3.5 8V5.7A1.7 1.7 0 0 1 5.2 4h3.4l2 2h8.2\"/>",
	flag: "<path d=\"M5 21V4m0 1h13l-3 4 3 4H5\"/>",
	agent: "<rect x=\"4\" y=\"7\" width=\"16\" height=\"12\" rx=\"3\"/><path d=\"M12 7V4m-3 8v2m6-2v2M2 12h2m16 0h2M9 19v2m6-2v2\"/>",
	edit: "<path d=\"M4 17.5 16.8 4.7a2.1 2.1 0 0 1 3 3L7 20.5H4z\"/><path d=\"m14.5 7 3 3M4 20.5h7\"/>",
	trash: "<path d=\"M4 7h16m-13 0 1 13h8l1-13M9 7V4h6v3m-5 4v5m4-5v5\"/>",
	undo: "<path d=\"M9 8 5 12l4 4M5 12h9a5 5 0 1 1 0 10\" transform=\"translate(0 -2)\"/>",
	external: "<path d=\"M13 5h6v6m0-6-9 9\"/><path d=\"M17 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5\"/>",
	calendar: "<rect x=\"4\" y=\"5.5\" width=\"16\" height=\"15\" rx=\"2\"/><path d=\"M8 3.5v4m8-4v4M4 10h16m-11 4h2m3 0h2m-7 3h2\"/>",
	tag: "<path d=\"M4 5v6l9 9 7-7-9-9H5a1 1 0 0 0-1 1Z\"/><circle cx=\"8\" cy=\"8\" r=\"1\"/>",
	archive: "<path d=\"M4 5h16v4H4zM6 9v10h12V9m-8 4h4\"/>",
	list: "<path d=\"M9 6h11M9 12h11M9 18h11\"/><circle cx=\"4.5\" cy=\"6\" r=\".7\"/><circle cx=\"4.5\" cy=\"12\" r=\".7\"/><circle cx=\"4.5\" cy=\"18\" r=\".7\"/>",
	download: "<path d=\"M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3\"/>",
	upload: "<path d=\"M12 16V4m-5 5 5-5 5 5M4 18v3h16v-3\"/>",
	copy: "<rect x=\"8\" y=\"8\" width=\"12\" height=\"12\" rx=\"2\"/><path d=\"M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3\"/>",
	move: "<path d=\"M4 12h15m-5-5 5 5-5 5\"/>",
	clock: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3.5 2\"/>",
	branch: "<circle cx=\"6\" cy=\"5\" r=\"2\"/><circle cx=\"6\" cy=\"19\" r=\"2\"/><circle cx=\"18\" cy=\"8\" r=\"2\"/><path d=\"M6 7v10m12-7c0 4-5 2-7 5l-3 2\"/>",
	gear: "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1m-8.6 8.6-2.1 2.1\"/>",
	refresh: "<path d=\"M19 8a7.5 7.5 0 0 0-13-2L4 8m0-4v4h4m-3 8a7.5 7.5 0 0 0 13 2l2-2m0 4v-4h-4\"/>"
};
function ge(e, t = "") {
	return `<svg class="icon ${D(t)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${he[e]}</svg>`;
}
// src/ui/panel-primitives.tsx
function M({ name: e, className: t = "" }) {
	return /* @__PURE__ */ (0, S.jsx)("svg", {
		className: `icon${t ? ` ${t}` : ""}`,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		focusable: "false",
		dangerouslySetInnerHTML: { __html: he[e] }
	});
}
function _e({ act: e, name: t, label: n, task: r, ...i }) {
	return /* @__PURE__ */ (0, S.jsx)(T, {
		className: "icon-button",
		act: e,
		task: r,
		title: n,
		"aria-label": n,
		...i,
		children: /* @__PURE__ */ (0, S.jsx)(M, { name: t })
	});
}
function ve({ children: e, className: t = "", role: n = "menu", label: r, id: i, popover: a }) {
	let o = te("menu");
	return /* @__PURE__ */ (0, S.jsx)("div", {
		ref: o,
		className: `popover ${t}`,
		role: n,
		"aria-label": r,
		id: i,
		popover: a,
		children: e
	});
}
function ye() {
	return /* @__PURE__ */ (0, S.jsx)("div", {
		className: "menu-rule",
		role: "separator"
	});
}
// src/core/i18n.ts
var be = {
	Sort: "排序",
	"Loading…": "加载中…",
	"Loading your task ledger…": "正在读取任务台账…",
	"Submitting…": "提交中…",
	"Submitting review…": "正在提交验收…",
	"Could not load task ledger": "无法读取任务台账",
	"Could not load preferences": "无法读取偏好设置",
	"Checklist progress": "清单完成进度",
	Markdown: "Markdown",
	"Agent inbox": "Agent 收件箱",
	"Workspace unavailable": "工作区暂不可用",
	"Could not load task data": "无法读取任务数据",
	"Task counts": "任务计数",
	"Task counts unavailable": "任务计数不可用",
	"Task ledger": "任务台账",
	Preferences: "偏好设置",
	"No tasks in this workspace": "此工作区还没有任务",
	"Choose another workspace or show all tasks.": "切换工作区，或显示全部任务。",
	"No scheduled work": "此日期没有任务",
	"No unscheduled work": "没有未排期任务",
	"Start your task ledger": "开始记录任务",
	"Capture a task here, then choose where and when to work on it.": "先记下一项任务，再选择工作区与期限。",
	"Your queue is clear": "待办队列已清空",
	"Completed work remains available in Done.": "已完成的任务仍可在“已完成”中查看。",
	"Completed work will appear here": "完成记录将显示在这里",
	"Finish a task from Open to record the result.": "在“未完成”中完成任务，即可留下记录。",
	"No records in the archive": "归档中还没有记录",
	"Archived tasks stay here until you restore or delete them.": "归档任务会保留在这里，直到恢复或删除。",
	"Nothing in this selection": "此选择没有匹配任务",
	"Change the filters or search to see more tasks.": "调整筛选或搜索条件以查看任务。",
	"No priority": "无优先级",
	"Task title": "任务标题",
	"Task title (required)": "任务标题（必填）",
	"Task content": "任务内容",
	"A short task title": "输入任务标题",
	"Due time": "到期时间",
	"No workspace selected": "未选择工作区",
	"Review the actual prompt below. Session form follows Orca settings.": "请核对下方实际提示词，会话形式遵循 Orca 设置。",
	"Acceptance criteria": "验收条件",
	"Acceptance criteria (optional)": "验收条件（可选）",
	"What must be true when this task is finished?": "任务完成时需要满足哪些条件？",
	"Started once": "已启动 1 次",
	"Started {count} times": "已启动 {count} 次",
	"Latest {time}": "最近 {time}",
	"Created {created} · Completed {completed} · Human reviews {review} · Agent activity {agent} · Overdue now {overdue}": "新增 {created} · 完成 {completed} · 人工验收 {review} · Agent 活动 {agent} · 当前逾期 {overdue}",
	"Pending review": "待验收",
	"No tasks pending review": "没有待验收任务",
	"List: {title}": "列表：{title}",
	Review: "回顾",
	"Review period": "回顾周期",
	"Daily review": "日报",
	"Weekly review": "周报",
	"Reference date": "参考日期",
	"Previous period": "上一周期",
	"Next period": "下一周期",
	"This week": "本周",
	"Loading review…": "正在读取回顾…",
	"Could not load review: {error}": "无法读取回顾：{error}",
	"Export report JSON": "导出报表 JSON",
	Period: "周期",
	List: "列表",
	"Snapshot at": "快照时刻",
	"End date exclusive": "不含结束日期",
	"Recorded events": "已记录事件",
	"Created tasks": "新增任务",
	"Completion events": "完成事件",
	"Human reviews": "人工验收",
	"Agent activity": "Agent 活动",
	"Overdue now": "当前逾期",
	events: "事件",
	"distinct tasks": "去重任务",
	"{count} distinct tasks": "{count} 项去重任务",
	"Current snapshot, not historical overdue": "当前快照，并非历史逾期",
	"History may be incomplete. Only retained events are included; earlier unrecorded work is not reconstructed.": "历史可能不完整。仅汇总已留存事件，不重建此前未记录的工作。",
	"Review uses this list and workspace; task filters do not apply.": "回顾使用当前列表和工作区范围，不使用任务视图的状态、搜索或标签筛选。",
	"Select a metric, then expand an event to inspect its source.": "选择统计项，再展开事件查看来源。",
	"No recorded sources in this selection.": "此范围没有已记录的来源。",
	"More sources": "更多来源",
	"Event sources": "事件来源",
	Time: "时间",
	Event: "事件",
	Task: "任务",
	Actor: "操作者",
	Target: "目标",
	Details: "详情",
	"Agent round": "Agent 轮次",
	Tasks: "任务",
	Calendar: "日历",
	Views: "视图",
	"Task status": "任务状态",
	"Previous month": "上个月",
	"Next month": "下个月",
	"Date tasks": "日期任务",
	"{count} tasks": "{count} 项任务",
	"Deadlines · current filters": "截止日期 · 当前筛选结果",
	"Add on this date": "在此日期添加",
	"Add without a deadline": "添加无期限任务",
	"Continue draft": "继续草稿",
	"No tasks on this date match the current filters.": "此日期没有符合当前筛选的任务。",
	"No undated tasks match the current filters.": "没有符合当前筛选的无期限任务。",
	"Orca cannot verify the current workspace. Choose a workspace or clear the scope.": "Orca 无法核实当前工作区，请选择工作区或清除范围。",
	"Workspace task ledger": "工作区任务台账",
	Language: "语言",
	System: "跟随系统",
	Settings: "设置",
	"Clear search": "清空搜索",
	"Collapse calendar": "收起日历",
	"Show calendar": "展开日历",
	"Calendar · deadlines by day": "日历 · 按天看截止",
	"New here? Add a task, pick a project and a deadline, or press Ctrl/⌘ Enter to save.": "第一次用？添加任务，选择项目与期限，或按 Ctrl/⌘ Enter 保存。",
	"{done} of {total} done": "已完成 {done}/{total}",
	Lists: "列表管理",
	"New list": "新建列表",
	"Rename this list": "重命名列表",
	"Delete this list": "删除此列表",
	"Export as Markdown": "导出 Markdown",
	"Export a backup (JSON)": "备份（JSON）",
	"Import a file…": "导入文件…",
	"Copy instructions for agents": "复制 Agent 录入说明",
	Backup: "备份",
	Import: "导入",
	Search: "搜索",
	"Close search": "关闭搜索",
	"Search to-dos": "搜索任务",
	Filter: "筛选",
	"Filter (active)": "筛选（已启用）",
	"New to-do": "添加任务",
	"Edit to-do": "编辑任务",
	"Add task": "添加任务",
	Close: "关闭",
	Rename: "重命名",
	"List name": "列表名称",
	"Lists, export and import": "列表、导入与导出",
	Scope: "范围",
	"Workspace scope": "工作区范围",
	"All workspaces": "全部工作区",
	"Current workspace": "当前工作区",
	"Not bound": "未绑定",
	"Clear filters": "清除筛选",
	Open: "未完成",
	Done: "已完成",
	All: "全部",
	Archived: "已归档",
	"Archive done": "归档已完成",
	"Clear done": "清理已完成",
	Manual: "手动排序",
	Priority: "优先级",
	"Due date": "截止时间",
	Newest: "最新创建",
	Oldest: "最早创建",
	Projects: "项目",
	Tags: "标签",
	Due: "期限",
	"Any time": "不限时间",
	Overdue: "已逾期",
	"Due today": "今天到期",
	"Due within a week": "一周内到期",
	"No due date": "无截止日期",
	Urgent: "紧急",
	High: "高",
	Medium: "中",
	Low: "低",
	None: "无",
	"Completion policy": "完成方式",
	"Manual completion": "手动完成",
	"Review agent result": "人工验收 Agent 结果",
	Project: "项目",
	Workspace: "工作区",
	"Project only (no workspace)": "仅项目（未选工作区）",
	"Not bound (no project)": "暂不绑定项目",
	"Custom name…": "自定义名称…",
	"Project name": "项目名称",
	"Deadline type": "期限类型",
	"No deadline": "无期限",
	"Date only": "仅日期",
	"Date and time": "日期和时间",
	"Due day": "截止日期",
	"Deadline time": "截止时刻",
	"UTC offset": "UTC 偏移",
	"Choose offset…": "选择偏移…",
	"Local time": "本地时间",
	"Quick entry": "快速录入",
	"Quick entry text": "快速录入文本",
	"Structured form": "结构化表单",
	"Create to-do": "确认创建待办",
	"Fix login tomorrow 18:00 #bug !high": "修复登录 明天18:00 #bug !高",
	"Put markers at the end of one line, separated by spaces. Editing this text rebuilds the preview.": "将标记放在单行末尾，用空格分隔。修改这段文本会重新生成预览。",
	"Kept in text: {tokens}": "已保留在正文：{tokens}",
	"This deadline is in the past.": "此期限已过。",
	"The selected list or target is no longer available. Choose another.": "所选列表或目标已不可用，请重新选择。",
	"Resolve the list or project first": "请先处理列表或项目候选",
	"Multiple matches. Choose one…": "有多个匹配项，请选择…",
	"Choose a match…": "请选择匹配项…",
	"Keep as text": "保留为文字",
	"List: {name}": "列表：{name}",
	"Project label: {name}": "项目文字标签：{name}",
	"Choose a list…": "请选择列表…",
	Reminder: "提醒",
	"Reminder timing": "提醒时间",
	"No reminder": "不提醒",
	"At deadline": "到点提醒",
	"1 hour before": "提前 1 小时",
	"24 hours before": "提前 24 小时",
	"Remind at": "提醒时刻",
	"Choose a valid deadline to preview the reminder.": "先设置有效期限以预览提醒时间。",
	Preview: "预览",
	Write: "编辑",
	Cancel: "取消",
	Add: "添加",
	Save: "保存",
	"Saving…": "保存中…",
	"Tags, e.g. bug, idea": "标签，例如 bug、idea",
	"New project name, e.g. website": "项目名称，例如 website",
	"Title, e.g. Fix the login redirect": "任务标题，例如修复登录跳转",
	"Details or a checklist. Type / for formatting.": "补充说明或检查清单，输入 / 插入格式。",
	"The directory may be incomplete. You can still save a to-do.": "目录可能不完整，仍可保存任务。",
	Refresh: "刷新",
	"New Agent conversation": "新建 Agent 对话",
	"Review launch": "预览启动",
	"Verifying…": "核实中…",
	"Start new session": "启动新对话",
	"Check this operation": "检查本次操作",
	"Edit binding": "修改绑定",
	"Choose Project…": "选择项目…",
	"Choose Worktree…": "选择工作区…",
	"Open launch workspace": "打开启动工作区",
	"Confirm new conversation": "确认新建对话",
	Agent: "Agent",
	"Needs review": "待验收",
	"Needs changes": "需要修改",
	"Accept and complete": "验收并完成",
	"Review result": "验收结果",
	Edit: "编辑",
	"Open project": "打开工作区",
	"Move up": "上移",
	"Move down": "下移",
	"Move to list…": "移至列表…",
	"Move to list": "移至列表",
	Archive: "归档",
	Restore: "恢复",
	Delete: "删除",
	"Delete…": "删除…",
	Keep: "保留",
	"Delete this to-do?": "删除这条任务？",
	"Show more": "展开",
	"Show less": "收起",
	"from an agent": "Agent 录入",
	working: "执行中",
	"needs you": "等待处理",
	waiting: "等待中",
	finished: "已结束",
	closed: "已关闭",
	"Result: success": "结果：成功",
	"Result: failure": "结果：失败",
	"Result: cancelled": "结果：已取消",
	"All done": "全部完成",
	"Nothing is open.": "当前没有未完成任务。",
	"Nothing done yet": "还没有已完成任务",
	"To-dos you finish are listed here.": "完成的任务会显示在这里。",
	"No to-dos": "开始记录一项任务",
	"Press + to add one.": "添加任务，再选择工作区和期限。",
	"Nothing archived": "暂无归档任务",
	"Done to-dos you put away are kept here.": "归档的任务保存在这里。",
	"No matches": "没有匹配任务",
	"Try another search or clear the filters.": "尝试其他搜索条件，或清除筛选。",
	"Add a to-do": "添加任务",
	"Activity history": "活动历史",
	"Older activity": "更早记录",
	"No activity recorded yet.": "尚无活动记录。",
	"Loading activity…": "正在读取活动…",
	Reminders: "提醒",
	"View to-do": "查看任务",
	Dismiss: "忽略",
	"Snooze until tomorrow": "明天此时提醒",
	"Targets needing attention": "需要处理的目标",
	"Targets need attention": "目标待核实",
	"Review binding": "检查绑定",
	"Keep unbound": "保留为未绑定",
	"Refresh targets": "刷新目标",
	"Delete confirmed removals…": "删除已确认移除的任务…",
	"Delete confirmed to-dos": "删除已确认任务",
	"Workspace removal confirmed. Text kept; binding detached.": "已确认工作区移除，正文已保留，绑定已解除。",
	"Target needs verification. It may be hidden, offline or absent from this listing. Binding kept.": "目标待核实，可能隐藏、离线或未列出。绑定已保留。",
	"Backup snapshot ready: to-dos, lists, activity and launch history.": "备份已就绪：任务、列表、活动与启动历史。",
	"Save prepared backup": "保存备份",
	"Preparing backup": "正在准备备份",
	Importing: "正在导入",
	"Duplicate legacy IDs prevented a full backup.": "旧任务 ID 重复，无法创建完整备份。",
	"Save rescue backup": "保存救援备份",
	"Save prepared rescue file": "保存已准备的救援文件",
	"Rescue backup ready. Keep this file for recovery.": "救援备份已就绪。请保留此文件以便恢复。",
	"Restore rescue backup": "恢复救援备份",
	"Restore backup": "确认恢复",
	"The rescue file contains full prompts and paths. Restore requires an empty ledger and has no in-app undo.": "救援文件包含完整提示词和路径。只能恢复到空台账，恢复后无法在产品内撤销。",
	"An empty ledger has no task records, activity, launch history or custom preferences. Default preferences are allowed.": "空台账没有任务记录（包括无法解析的记录）、活动、启动历史或自定义偏好。允许保留默认偏好。",
	"{todos} task records · {prefs} preference fields · {activity} activity records · {launches} launch records": "{todos} 条任务记录 · {prefs} 项偏好字段 · {activity} 条活动记录 · {launches} 条启动记录",
	"{count} history records refer to duplicate IDs. They remain associated with their old ID group.": "{count} 条历史记录引用重复 ID，仍归属原有 ID 组。",
	"Duplicate legacy IDs": "重复的旧任务 ID",
	"{id} · {count} occurrences": "{id} · 出现 {count} 次",
	"Legacy ID {id} · {count} launch records": "旧任务 ID {id} · {count} 条启动记录",
	"Legacy ID group {id}": "旧任务 ID 组 {id}",
	"Rescue backup restored. Keep the file. This restore has no in-app undo.": "救援备份已恢复。请保留文件。本次恢复无法在产品内撤销。",
	"A rescue backup requires an empty ledger. Nothing was restored.": "救援备份只能恢复到空台账，本次未写入。",
	"A rescue backup requires duplicate legacy to-do IDs.": "只有旧任务 ID 重复时才能保存救援备份。",
	"Unsupported rescue backup version.": "不支持此救援备份版本。",
	"Invalid rescue backup collections.": "救援备份的集合格式无效。",
	"This to-do ID is duplicated. No single record was changed.": "此任务 ID 重复，未更改任何单条记录。",
	"Review this rescue backup again before restoring.": "请重新预览此救援备份，再确认恢复。",
	"A pending storage write must be recovered before using a rescue backup.": "请先恢复待处理的存储事务，再使用救援备份。",
	"Backup exceeds the 16 MiB file limit.": "备份超过 16 MiB 文件限制。",
	"Import exceeds the 16 MiB file limit.": "导入文件超过 16 MiB 限制。",
	"Invalid import file or file exceeds 16 MiB.": "导入文件无效或超过 16 MiB 限制。",
	"The launch journal is invalid.": "启动日志无效。",
	"Invalid activity record.": "活动记录无效。",
	Undo: "撤销",
	Retry: "重试",
	Today: "今天",
	Tomorrow: "明天",
	"Undo window: {seconds}s": "撤销有效期：{seconds}秒",
	"{count} open": "{count} 项未完成",
	"{count} urgent": "{count} 项紧急",
	"{count} overdue": "{count} 项逾期",
	"{count} due soon": "{count} 项即将到期",
	"{count} due today": "{count} 项今天到期",
	"Show {view} to-dos, {count} listed": "显示{view}任务，共 {count} 项",
	"Rename the list, now \"{title}\"": "重命名列表，当前为“{title}”",
	"New Agent conversation for \"{title}\"": "为“{title}”新建 Agent 对话",
	"Mark done \"{title}\"": "完成“{title}”",
	"Reopen \"{title}\"": "重新打开“{title}”",
	"Actions for \"{title}\"": "“{title}”的更多操作",
	"Snooze {count} min": "{count} 分钟后提醒",
	"{count} minutes before": "提前 {count} 分钟",
	"Desktop notification skipped during quiet hours": "免打扰期间未发送桌面通知",
	"Desktop notification not delivered": "桌面通知未送达",
	"Desktop delivery not confirmed": "桌面通知送达情况未知",
	"Desktop notification delivered": "桌面通知已送达",
	"Snoozed until": "稍后提醒时间",
	"This clock time occurs twice. Choose an offset.": "此本地时间出现两次，请选择 UTC 偏移。",
	"Keyboard shortcut": "快捷键",
	"No project": "无项目",
	Clear: "清除",
	"Other name…": "其他名称…",
	"Orca projects": "Orca 项目",
	"Text labels (not bound)": "文字标签（未绑定）",
	"No reminders to handle.": "暂无需要处理的提醒。",
	now: "刚刚",
	"{count}m ago": "{count} 分钟前",
	"{count}h ago": "{count} 小时前",
	"{count}d ago": "{count} 天前",
	"{count} to-do(s) due soon": "{count} 项任务即将到期",
	"Not listed": "未列出",
	"project only": "仅绑定项目",
	"cannot open by ID": "无法核实工作区定位",
	"Actual prompt": "实际提示词",
	"Launch Project": "启动项目",
	"Launch Worktree": "启动工作区",
	"Launch Agent": "启动 Agent",
	Worktree: "工作区",
	Host: "主机",
	"Working directory": "工作目录",
	"Starting…": "启动中…",
	"Check recorded outcome": "检查已记录结果",
	"Recover original launch": "恢复原启动操作",
	"Not listed — reselect Project": "未列出，请重新选择项目",
	"Not listed — reselect Worktree": "未列出，请重新选择工作区",
	"Context: to-do body": "上下文：任务正文",
	" with your configured prefix": "及设置中的提示词前缀",
	". Session form follows Orca settings.": "。会话形式遵循 Orca 设置。",
	"Orca operation": "Orca 操作",
	"Chat session": "聊天会话",
	"Terminal handle": "终端句柄",
	Prompt: "提示词",
	"Recover the original launch using Orca's recorded operation ID and original prompt.": "使用 Orca 记录的操作 ID 和原提示词恢复原启动。",
	"Launch outcome unknown — inspect the target before another launch.": "启动结果未知，再次启动前请检查目标工作区。",
	user: "用户",
	agent: "Agent",
	system: "系统",
	import: "导入",
	undo: "撤销",
	created: "创建",
	deleted: "删除",
	updated: "修改",
	completed: "完成",
	reopened: "重新打开",
	archived: "归档",
	restored: "恢复",
	moved: "移动",
	"binding changed": "修改绑定",
	"target removed": "目标移除",
	"target kept": "保留目标记录",
	"agent linked": "关联 Agent",
	"agent unlinked": "解除 Agent 关联",
	"agent state": "Agent 状态",
	"review requested": "等待验收",
	"review decided": "验收决定",
	"launch recorded": "记录启动回执",
	"No matches for these filters.": "当前筛选没有匹配项。",
	"Nothing matches.": "没有匹配任务。",
	"No match": "没有匹配任务",
	"No to-do matches the search and filters.": "尝试其他搜索条件，或清除筛选。",
	"Due soon": "即将到期",
	"not listed": "未列出",
	"Select all": "全选",
	"Delete \"{title}\" and its {count} to-do(s), including completed and archived?": "删除“{title}”及其 {count} 项任务（含已完成和归档）？",
	"Delete {count} done?": "删除 {count} 项已完成任务？",
	"Put the done to-dos listed here away": "归档当前列出的已完成任务",
	"Delete these {count} to-dos? Undo will be available.": "删除这 {count} 项任务？之后可以撤销。",
	"Confirm removed target cleanup": "确认清理已移除目标",
	"Remind at {time}": "提醒时刻 {time}",
	"Snoozed until {time}": "稍后提醒时间 {time}",
	"At the same local time": "明天相同本地时间",
	"This time does not exist in {zone}. Choose another time.": "此本地时间在 {zone} 不存在，请选择其他时间。",
	"Nothing to preview.": "暂无可预览内容。",
	"{count}d overdue": "逾期 {count} 天",
	"Previous target": "原目标",
	removed: "已移除",
	"Edit deadline": "修改期限",
	"Context: to-do body{prefix}. Session form follows Orca settings.": "上下文：任务正文{prefix}。会话形式遵循 Orca 设置。",
	Folder: "文件夹",
	"Section title": "分节标题",
	"Notes list": "事项条目",
	"Ordered steps": "步骤列表",
	"Task checklist": "任务清单",
	"Quoted context": "引用上下文",
	"Code excerpt": "代码片段",
	Emphasize: "强调重点",
	"Side note": "斜体备注",
	"Cross out": "划掉内容",
	"Code token": "行内代码",
	"Reference link": "参考链接",
	"No matching formats": "没有匹配格式",
	"Text formats": "文本格式",
	"Could not save: {error}": "无法保存：{error}",
	"Could not save to-dos: {error}": "无法保存任务：{error}",
	"Could not refresh to-dos: {error}": "无法刷新任务：{error}",
	"Could not undo: {error}": "无法撤销：{error}",
	"Undo: {action}": "撤销：{action}",
	"{action} (operation {position})": "{action}（操作 {position}）",
	"Deleted \"{title}\".": "已删除“{title}”。",
	"Archived \"{title}\".": "已归档“{title}”。",
	"Moved \"{title}\" to {name}.": "已将“{title}”移至{name}。",
	"Kept \"{title}\" without a binding.": "已保留“{title}”并解除绑定。",
	"Could not update completion: {error}": "无法更新完成状态：{error}",
	"Could not review agent result: {error}": "无法验收 Agent 结果：{error}",
	"Could not refresh preferences: {error}": "无法刷新偏好设置：{error}",
	"Could not save preferences: {error}": "无法保存偏好设置：{error}",
	"Could not release temporary transfer: {error}": "无法清理临时传输：{error}",
	"Could not load reminders: {error}": "无法加载提醒：{error}",
	"Could not update reminder: {error}": "无法更新提醒：{error}",
	"Could not open {name}: {error}": "无法打开 {name}：{error}",
	"Could not delete the list: {error}": "无法删除列表：{error}",
	"Could not import to-dos: {error}": "无法导入任务：{error}",
	"Could not read the file: {error}": "无法读取文件：{error}",
	"Could not copy: {error}": "无法复制：{error}",
	"Could not open the link: {error}": "无法打开链接：{error}",
	"Could not load: {error}": "无法加载：{error}",
	"The to-do changed elsewhere. Your draft is still here. Reopen the latest copy before retrying.": "任务已在其他位置更改，草稿仍保留。请重新打开最新版本后重试。",
	"This to-do was removed elsewhere. Your draft is still here.": "任务已在其他位置移除，草稿仍保留。",
	"The list changed elsewhere. The name was not saved.": "列表已在其他位置更改，名称未保存。",
	"Undid {restored} of {count} applicable changes.": "已撤销 {count} 项适用更改中的 {restored} 项。",
	"Kept without a binding.": "已保留任务并解除绑定。",
	"Deleted {count} affected to-dos.": "已删除 {count} 项受影响任务。",
	"Deleted \"{title}\" and {count} to-do(s).": "已删除“{title}”及其 {count} 项任务。",
	"Deleted {count} done to-do.": "已删除 {count} 项已完成任务。",
	"Deleted {count} done to-dos.": "已删除 {count} 项已完成任务。",
	"Archived {count} done to-do.": "已归档 {count} 项已完成任务。",
	"Archived {count} done to-dos.": "已归档 {count} 项已完成任务。",
	"Archived.": "已归档。",
	"Deleted.": "已删除。",
	"Moved to {name}.": "已移至 {name}。",
	"Saved {name}.": "已保存 {name}。",
	"Invalid backup chunk. Prepare the backup again.": "备份分块无效，请重新准备备份。",
	"Save or cancel your edit first.": "请先保存或取消编辑。",
	"This Orca cannot save files from a plugin.": "当前 Orca 版本不支持从插件保存文件。",
	"Wait for the current backup or import to finish.": "请等待当前备份或导入完成。",
	"Import file exceeds the 16 MiB file limit.": "导入文件超过 16 MiB 限制。",
	"Imported {count} to-do(s), {activityCount} activity record(s), and {launchCount} launch record(s). Undo affects only added to-dos.": "已导入 {count} 项任务、{activityCount} 条活动记录及 {launchCount} 条启动记录。撤销仅影响新增任务。",
	"Imported {count} list(s).": "已导入 {count} 个列表。",
	"Nothing new in that file.": "文件中没有新增内容。",
	"Imported {count} to-do.": "已导入 {count} 项任务。",
	"Imported {count} to-dos.": "已导入 {count} 项任务。",
	"Copied. Paste it to an agent.": "已复制，可粘贴给 Agent。",
	"Could not copy to the clipboard.": "无法复制到剪贴板。",
	"Check this operation before starting another conversation.": "再次新建对话前，请先检查本次操作。",
	"Drag to re-order (or focus and press ↑ ↓)": "拖动以调整顺序（或聚焦后按 ↑ ↓）",
	"Re-order \"{title}\": drag, or press the up and down arrow keys": "调整“{title}”的顺序：拖动，或按上下方向键",
	"Edit outside the current view": "编辑当前视图外的任务",
	"Text label (not bound)": "文字标签（未绑定）",
	"Show only #{tag}": "仅显示 #{tag}",
	"Sent to {name}": "已发送给 {name}",
	"Added through the agent inbox": "通过 Agent 收件箱添加"
};
function xe(e, t = "en") {
	return e === "auto" ? t.toLowerCase().startsWith("zh") ? "zh-CN" : "en" : e;
}
function N(e, t = typeof document > "u" ? "en" : navigator.language) {
	let n = xe(e, t);
	return (e, t = {}) => (n === "zh-CN" ? be[e] ?? e : e).replace(/\{(\w+)\}/g, (e, n) => String(t[n] ?? e));
}
// src/core/deadline.ts
var Se = 6e4, Ce = 1440 * Se, we = (e) => String(e).padStart(2, "0");
function Te(e) {
	if (typeof e != "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e) || e.startsWith("0000")) return !1;
	let t = Date.parse(`${e}T00:00Z`);
	return Number.isFinite(t) && new Date(t).toISOString().startsWith(`${e}T`);
}
function P(e) {
	if (typeof e != "number" || !Number.isSafeInteger(e)) return !1;
	let t = new Date(e).getFullYear();
	return t >= 1 && t <= 9999;
}
function Ee(e) {
	let t = new Date(e);
	return `${String(t.getFullYear()).padStart(4, "0")}-${we(t.getMonth() + 1)}-${we(t.getDate())}`;
}
function De(e, t) {
	return new Date(Date.parse(`${e}T00:00Z`) + t * Ce).toISOString().split("T", 1)[0];
}
function Oe(e) {
	let t = new Date(e);
	return `${Ee(e)}T${we(t.getHours())}:${we(t.getMinutes())}`;
}
function F(e) {
	let t = -new Date(e).getTimezoneOffset();
	return `UTC${t < 0 ? "-" : "+"}${we(Math.floor(Math.abs(t) / 60))}:${we(Math.abs(t) % 60)}`;
}
function ke(e) {
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(e) || !Te(e.slice(0, 10))) return [];
	let t = Date.parse(e);
	if (!P(t) || Oe(t) !== e) return [];
	let n = (e) => new Date(e).getTimezoneOffset(), r = t + (n(t + Ce) - n(t)) * Se;
	return r > t && Oe(r) === e ? [t, r] : [t];
}
function Ae(e) {
	let t = ke(e);
	return t.length === 1 ? {
		kind: "instant",
		at: t[0]
	} : {
		kind: "time",
		local: e
	};
}
function je(e, t) {
	if (e && typeof e == "object") {
		let t = e;
		if (t.kind === "day") return {
			kind: "day",
			day: Te(t.day) ? t.day : ""
		};
		if (t.kind === "time") return {
			kind: "time",
			local: typeof t.local == "string" ? t.local.slice(0, 16) : ""
		};
		if (t.kind === "instant") return P(t.at) ? {
			kind: "instant",
			at: t.at
		} : {
			kind: "time",
			local: ""
		};
		if (t.kind === "none") return { kind: "none" };
	}
	return Te(t) ? {
		kind: "day",
		day: t
	} : { kind: "none" };
}
function Me(e) {
	return e.kind === "none" || e.kind === "day" && Te(e.day) || e.kind === "instant" && P(e.at);
}
var Ne = [
	0,
	5,
	15,
	30,
	60,
	1440
];
function Pe(e) {
	return typeof e == "number" && Ne.some((t) => t === e);
}
function Fe(e, t) {
	return e - t * Se;
}
function Ie(e, t) {
	let { deadlineAt: n, remindBeforeMinutes: r } = e;
	return n !== void 0 && P(n) && Pe(r) && r > 0 && t >= Fe(n, r) && t < n;
}
function Le(e, t) {
	let { deadlineAt: n, remindBeforeMinutes: r } = e;
	if (n === void 0 || !P(n) || n <= t) return;
	let i = Pe(r) && r > 0 ? Fe(n, r) : n;
	return i > t ? i : n;
}
function Re(e, t, n) {
	return P(e) ? Pe(n) && P(Fe(e, n)) ? {
		deadlineAt: e,
		remindBeforeMinutes: n
	} : { deadlineAt: e } : Te(t) ? { due: t } : {};
}
function ze(e, t) {
	return (Date.parse(`${t}T00:00Z`) - Date.parse(`${e}T00:00Z`)) / Ce;
}
function Be(e, t) {
	let n = e.deadlineAt === void 0 ? e.due : Ee(e.deadlineAt);
	if (!n) return;
	let r = ze(Ee(t), n);
	return r < 0 || e.deadlineAt !== void 0 && e.deadlineAt <= t ? "overdue" : r === 0 ? "today" : r > 7 ? "later" : "soon";
}
function Ve(e) {
	return e.deadlineAt ?? (e.due ? Date.parse(`${e.due}T24:00`) - 1 : Infinity);
}
function He(e, t, n = "en") {
	let r = ze(t, e), i = N(n);
	if (r <= 1) return r < 0 ? i("{count}d overdue", { count: -r }) : i(r === 0 ? "Today" : "Tomorrow");
	let a = r < 7 ? { weekday: "short" } : {
		month: "short",
		day: "numeric",
		...e.slice(0, 4) === t.slice(0, 4) ? {} : { year: "numeric" }
	};
	return new Intl.DateTimeFormat(n === "en" ? "en-US" : n, {
		...a,
		timeZone: "UTC"
	}).format(/* @__PURE__ */ new Date(`${e}T00:00Z`));
}
// src/core/types.ts
var Ue = [
	"urgent",
	"high",
	"medium",
	"low",
	"none"
], We = [
	"working",
	"blocked",
	"waiting",
	"done",
	"gone"
], Ge = [
	"success",
	"failure",
	"cancellation",
	"superseded",
	"interruption",
	"unconfirmed"
], Ke = "default", qe = {
	urgent: "Urgent",
	high: "High",
	medium: "Medium",
	low: "Low",
	none: "No priority"
};
function Je(e) {
	return e.priority ?? "none";
}
function Ye(e) {
	return e.list ?? "default";
}
function Xe(e) {
	return e.state === "done" && e.settled === !0 && P(e.startedAt) && P(e.outcomeAt) && e.outcomeAt > e.startedAt && (e.outcome === void 0 || e.outcome === "success");
}
function Ze(e) {
	let t = e.agent;
	return !e.done && e.archivedAt === void 0 && e.completionPolicy === "review_required" && t && Xe(t) && t.review?.status === "pending" && t.review.at === t.outcomeAt ? t.review : void 0;
}
// src/core/binding.ts
function Qe(e) {
	return typeof e == "string" && e.length > 0 && e.trim() === e && !e.includes("\0");
}
function $e(e, t) {
	return JSON.stringify([e, t]);
}
function et(e, t, n) {
	return JSON.stringify([
		e,
		t,
		n
	]);
}
function tt(e) {
	return e ? e.kind === "project" ? `only:${$e(e.hostId, e.projectId)}` : et(e.hostId, e.projectId, e.workspaceId) : "unbound";
}
function nt(e, t) {
	let n = e.binding;
	return t === "all" || t === tt(n) || !!n && t === $e(n.hostId, n.projectId);
}
function rt(e) {
	if (!e || typeof e != "object") return;
	let { kind: t, hostId: n, projectId: r, projectName: i, workspaceId: a, workspaceName: o } = e;
	if (!Qe(n) || !Qe(r)) return;
	let s = {
		hostId: n,
		projectId: r,
		projectName: typeof i == "string" && i ? i : r
	};
	if (t === "project") return {
		kind: t,
		...s
	};
	if (t === "workspace" && Qe(a)) return {
		kind: t,
		...s,
		workspaceId: a,
		workspaceName: typeof o == "string" && o ? o : a
	};
}
function it(e) {
	if (e === "all" || e === "unbound" || e === "current") return !0;
	if (typeof e != "string") return !1;
	let t = e.startsWith("only:"), n = t ? e.slice(5) : e;
	try {
		let e = JSON.parse(n);
		return Array.isArray(e) && (e.length === 2 || !t && e.length === 3) && e.every(Qe) && JSON.stringify(e) === n;
	} catch {
		return !1;
	}
}
// src/core/removal.ts
function at(e) {
	if (!e || typeof e != "object") return;
	let t = e, n = rt(t.binding);
	if (n?.kind === "workspace" && Qe(t.path) && P(t.at) && (t.status === "pending" || t.status === "kept")) return {
		binding: n,
		path: t.path,
		at: t.at,
		status: t.status
	};
}
// src/core/launch.ts
function ot(e) {
	if (!e || typeof e != "object") return;
	let t = e, n = rt(t.binding);
	if (n?.kind === "workspace" && Qe(t.path) && Qe(t.environment) && Qe(t.worktree) && /^(identity:|id:).+/.test(t.worktree) && (t.resolvedId === void 0 || Qe(t.resolvedId))) return {
		binding: n,
		path: t.path,
		environment: t.environment,
		worktree: t.worktree,
		...t.resolvedId === void 0 ? {} : { resolvedId: t.resolvedId }
	};
}
function st(e) {
	if (!e || typeof e != "object") return;
	let t = e, n = ot(t.target), r = t.outcome && typeof t.outcome == "object" ? t.outcome : void 0;
	if (Qe(t.id) && P(t.at) && Qe(t.agent) && n && r && Qe(r.handle) && typeof t.detail == "string" && (t.promptOutcome === "journaled" || t.promptOutcome === "handed-to-terminal" || t.promptOutcome === "not-delivered" || t.promptOutcome === "unconfirmed") && (r.kind === "terminal" || r.kind === "structured" && Qe(r.sessionId)) && (t.operationId === void 0 || Qe(t.operationId))) return {
		id: t.id,
		at: t.at,
		agent: t.agent,
		target: n,
		detail: t.detail,
		promptOutcome: t.promptOutcome,
		outcome: r.kind === "terminal" ? {
			kind: "terminal",
			handle: r.handle
		} : {
			kind: "structured",
			handle: r.handle,
			sessionId: r.sessionId
		},
		...t.operationId ? { operationId: t.operationId } : {}
	};
}
// src/core/todo-decoder.ts
var ct = [
	"pending",
	"changes_requested",
	"accepted"
], I = ["manual", "review_required"];
function lt(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		if (typeof n != "string") continue;
		let e = n.trim().replace(/^#+/, "").replace(/[\s,]+/g, "-");
		e && !t.has(e.toLowerCase()) && t.set(e.toLowerCase(), e);
	}
	return [...t.values()];
}
function ut(e) {
	if (typeof e != "object" || !e) return;
	let t = e, n = mt(t);
	if (!n) return;
	let r = {
		...n,
		title: typeof t.title == "string" && t.title ? t.title : "Agent",
		sentAt: P(t.sentAt) ? t.sentAt : 0
	};
	typeof t.environmentId == "string" && t.environmentId && (r.environmentId = t.environmentId);
	let i = We.find((e) => e === t.state), a = Ge.find((e) => e === t.outcome);
	i && (r.state = i), a && (r.outcome = a), t.started === !0 && (r.started = !0), P(t.startedAt) && (r.startedAt = t.startedAt), P(t.outcomeAt) && (r.outcomeAt = t.outcomeAt), typeof t.settled == "boolean" && (r.settled = t.settled);
	let o = t.review;
	if (o && typeof o == "object" && "status" in o && "at" in o && P(o.at)) {
		let e = ct.find((e) => e === o.status);
		e && (r.review = {
			status: e,
			at: o.at
		});
	}
	return r;
}
function dt(e) {
	let t = [], n = 0, r = 0;
	for (; r < e.length;) {
		let i = e.indexOf("](agent:", r);
		if (i < 0) break;
		let a = Math.max(n - 1, e.lastIndexOf("\n", i - 1), e.lastIndexOf("]", i - 1)), o = e.indexOf("[@", a + 1), s = e.indexOf(")", i + 8);
		if (s < 0) break;
		o >= 0 && o + 2 < i && !/\s/.test(e.slice(i + 8, s)) ? (t.push(e.slice(n, o), "@", e.slice(o + 2, i)), n = s + 1, r = n) : r = i + 8;
	}
	return t.join("") + e.slice(n);
}
function ft(e) {
	return pt(e).todos;
}
function pt(e) {
	if (!Array.isArray(e)) return {
		todos: [],
		preserved: []
	};
	let t = [];
	return {
		todos: e.flatMap((e) => {
			if (typeof e != "object" || !e) return t.push(e), [];
			let n = e;
			if (typeof n.id != "string" || typeof n.text != "string") return t.push(e), [];
			let r = {
				id: n.id,
				text: dt(n.text),
				done: n.done === !0,
				createdAt: typeof n.createdAt == "number" ? n.createdAt : 0
			}, i = ut(n.agent), a = rt(n.binding), o = at(n.removedTarget), s = st(n.launch), c = Array.isArray(n.tags) ? lt(n.tags) : [], l = Ue.find((e) => e === n.priority), u = I.find((e) => e === n.completionPolicy);
			return i && (r.agent = i), a && (r.binding = a), o && (r.removedTarget = o), s && (r.launch = s), c.length && (r.tags = c), l && l !== "none" && (r.priority = l), u && (r.completionPolicy = u), typeof n.acceptance == "string" && n.acceptance.trim() && (r.acceptance = n.acceptance.trim()), typeof n.project == "string" && n.project && (r.project = n.project), typeof n.doneAt == "number" && (r.doneAt = n.doneAt), typeof n.archivedAt == "number" && (r.archivedAt = n.archivedAt), (n.completedBy === "manual" || n.completedBy === "auto" || n.completedBy === "review") && (r.completedBy = n.completedBy), typeof n.list == "string" && n.list && n.list !== "default" && (r.list = n.list), n.origin === "agent" && (r.origin = "agent"), Object.assign(r, Re(n.deadlineAt, n.due, n.remindBeforeMinutes)), [r];
		}),
		preserved: t
	};
}
function mt(e) {
	return e.sessionId === void 0 ? Qe(e.terminalId) ? { terminalId: e.terminalId } : void 0 : Qe(e.sessionId) && Qe(e.hostId) && Qe(e.workspaceId) && e.terminalId === void 0 ? {
		sessionId: e.sessionId,
		hostId: e.hostId,
		workspaceId: e.workspaceId
	} : void 0;
}
function ht(e) {
	return {
		...mt(e),
		sentAt: e.sentAt,
		...e.environmentId ? { environmentId: e.environmentId } : {}
	};
}
// src/core/prefs.ts
var gt = [
	"open",
	"done",
	"all",
	"archived"
], _t = [
	"manual",
	"priority",
	"due",
	"newest",
	"oldest"
], vt = [
	"any",
	"overdue",
	"today",
	"week",
	"none"
], yt = {
	manual: "Manual",
	priority: "Priority",
	due: "Due date",
	newest: "Newest",
	oldest: "Oldest"
}, bt = {
	any: "Any time",
	overdue: "Overdue",
	today: "Due today",
	week: "Due within a week",
	none: "No due date"
}, xt = "Inbox", St = {
	language: "auto",
	lists: [{
		id: Ke,
		title: xt
	}],
	list: Ke,
	view: "open",
	scope: "all",
	sort: "priority",
	hiddenProjects: [],
	hiddenPriorities: [],
	tags: [],
	due: "any",
	agentKind: "claude"
};
function Ct(e, t = xt) {
	return (e.match(/\S+/g) ?? []).join(" ").slice(0, 40).trimEnd() || t;
}
function wt(e) {
	return Array.isArray(e) ? e.filter((e) => typeof e == "string") : [];
}
function Tt(e, t, n) {
	return e.find((e) => e === t) ?? n;
}
function Et(e) {
	let t = e && typeof e == "object" ? e : {}, n = /* @__PURE__ */ new Map();
	if (Array.isArray(t.lists)) for (let e of t.lists) {
		if (!e || typeof e != "object" || !("id" in e) || typeof e.id != "string" || !e.id || n.has(e.id)) continue;
		let t = "title" in e && typeof e.title == "string" ? e.title : "";
		n.set(e.id, {
			id: e.id,
			title: Ct(t)
		});
	}
	let r = [...n.values()];
	n.has("default") || r.unshift({
		id: Ke,
		title: Ct(typeof t.title == "string" ? t.title : "")
	});
	let i = r.find((e) => e.id === t.list) ?? r[0];
	return {
		language: t.language === "zh-CN" || t.language === "en" ? t.language : "auto",
		lists: r,
		list: i.id,
		view: Tt(gt, t.view, St.view),
		scope: it(t.scope) ? t.scope : St.scope,
		sort: Tt(_t, t.sort, St.sort),
		hiddenProjects: wt(t.hiddenProjects),
		hiddenPriorities: wt(t.hiddenPriorities).flatMap((e) => {
			let t = Ue.find((t) => t === e);
			return t ? [t] : [];
		}),
		tags: wt(t.tags),
		due: Tt(vt, t.due, St.due),
		agentKind: typeof t.agentKind == "string" && t.agentKind ? t.agentKind : St.agentKind
	};
}
function Dt(e) {
	return e.lists.find((t) => t.id === e.list) ?? e.lists[0];
}
function Ot(e, t, n) {
	let r = {
		id: t,
		title: Ct(n, "New list")
	};
	return {
		...e,
		list: t,
		lists: e.lists.concat(r)
	};
}
function kt(e, t, n) {
	let r = e.lists.map((e) => e.id === t ? {
		...e,
		title: Ct(n, e.title)
	} : e);
	return {
		...e,
		lists: r
	};
}
// src/ui/state.ts
var At = 9e3, jt = {
	text: "",
	project: "",
	custom: !1,
	customProject: "",
	priority: "none",
	tags: "",
	deadline: { kind: "none" }
};
function Mt(e) {
	let t = e && typeof e == "object" ? e : {}, n = (e) => typeof t[e] == "string" ? t[e] : "", r = {
		...jt,
		text: n("text"),
		project: n("project"),
		customProject: n("customProject"),
		custom: t.custom === !0,
		tags: n("tags"),
		priority: Ue.find((e) => e === t.priority) ?? "none",
		deadline: je(t.deadline, t.due)
	}, i = r.custom ? void 0 : rt(t.binding);
	i && (r.binding = i), typeof t.acceptance == "string" && (r.acceptance = t.acceptance);
	let a = r.deadline;
	return (a.kind === "day" && !a.day || a.kind === "time" && !a.local) && (r.deadline = { kind: "none" }), (r.deadline.kind === "instant" || r.deadline.kind === "time") && Pe(t.remindBeforeMinutes) && (r.remindBeforeMinutes = t.remindBeforeMinutes), r;
}
function Nt(e) {
	let t = Mt({
		...e,
		tags: e.tags?.join(", ") ?? "",
		deadline: e.deadlineAt === void 0 ? void 0 : {
			kind: "instant",
			at: e.deadlineAt
		}
	});
	return t.id = e.id, e.completionPolicy && (t.completionPolicy = e.completionPolicy), t;
}
function Pt(e) {
	let t = { text: e.text.trim() }, n = e.custom ? e.customProject.trim() : e.project.trim(), r = lt(e.tags.split(/[\s,]+/));
	n && (t.project = n), r.length && (t.tags = r), e.acceptance?.trim() && (t.acceptance = e.acceptance.trim()), e.binding && !e.custom && (t.binding = e.binding), e.completionPolicy && (t.completionPolicy = e.completionPolicy), e.priority !== "none" && (t.priority = e.priority);
	let i = e.deadline;
	return Object.assign(t, Re(i.kind === "instant" ? i.at : void 0, i.kind === "day" ? i.day : void 0, e.remindBeforeMinutes));
}
var Ft = [
	"priority",
	"remind-before",
	"deadline-offset",
	"launch-project",
	"launch-workspace",
	"launch-agent",
	"review-mode",
	"move-destination"
];
function It(e) {
	return e.todoLoad.status === "ready" && e.prefsLoad.status === "ready";
}
function Lt(e) {
	return e === "tasks" || e === "calendar";
}
function Rt(e, t) {
	return e.includes(t) ? [...e] : [...e, t];
}
function zt(e, t) {
	return e.filter((e) => e !== t);
}
function Bt() {
	return {
		screen: "tasks",
		calendarOpen: !1,
		calendar: {
			day: Ee(Date.now()),
			undated: !1
		},
		review: {
			mode: "week",
			day: Ee(Date.now()),
			metric: "all",
			limit: 50,
			data: { status: "idle" }
		},
		todos: [],
		reminders: [],
		remindersOpen: !1,
		targetsOpen: !1,
		launches: [],
		activity: { items: [] },
		activityOpen: !1,
		activityBusy: !1,
		confirmRemoved: null,
		prefs: structuredClone(St),
		search: "",
		renaming: !1,
		searching: !1,
		projects: [],
		focusedWorkspaceId: null,
		projectLabels: [],
		coverage: {
			projects: "unavailable",
			workspaces: "unavailable"
		},
		adding: !1,
		draft: structuredClone(jt),
		savingForms: [],
		row: null,
		popover: null,
		pickScope: void 0,
		confirmClear: !1,
		confirmList: null,
		expanded: [],
		toast: null,
		undoReceipts: [],
		undoPending: [],
		reviewSubmitting: [],
		todoLoad: { status: "loading" },
		prefsLoad: { status: "loading" }
	};
}
// src/core/task-presentation.ts
function Vt(e) {
	return e.map((e, t) => ({
		task: e,
		index: t
	})).sort((e, t) => {
		let n = Ue.indexOf(Je(e.task)) - Ue.indexOf(Je(t.task));
		if (n) return n;
		let r = e.task.createdAt - t.task.createdAt;
		return Number.isNaN(r) ? 0 : r || e.index - t.index;
	}).map(({ task: e }) => e);
}
function Ht(e) {
	return O(e.text);
}
function Ut(e, t) {
	let n = {
		open: 0,
		done: 0,
		urgent: 0,
		overdue: 0,
		dueSoon: 0,
		archived: 0,
		review: 0
	};
	for (let r of e) r.archivedAt === void 0 ? r.done ? n.done++ : (n.open++, Je(r) === "urgent" && n.urgent++, Ze(r) && n.review++, t !== void 0 && (Be(r, t) === "overdue" && n.overdue++, Ie(r, t) && n.dueSoon++)) : n.archived++;
	return n;
}
// src/core/task-labels.ts
function Wt(e) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map();
	function r(e, t, n, r) {
		let i = e.get(t);
		i || (i = {
			key: t,
			label: n,
			tasks: /* @__PURE__ */ new Set()
		}, e.set(t, i)), i.tasks.add(r);
	}
	for (let i of e) r(t, i.project || "", i.project || "", i), i.tags?.forEach((e) => r(n, e.toLowerCase(), e, i));
	let i = (e, t) => e.label.localeCompare(t.label);
	return {
		projects: [...t.values()].sort((e, t) => e.key === t.key ? 0 : e.key ? t.key ? i(e, t) : -1 : 1),
		tags: [...n.values()].sort(i)
	};
}
// src/core/calendar.ts
function Gt(e) {
	return e.deadlineAt === void 0 ? e.due : Ee(e.deadlineAt);
}
function Kt(e) {
	let t = `${e.slice(0, 7)}-01`, n = ((/* @__PURE__ */ new Date(`${t}T00:00Z`)).getUTCDay() + 6) % 7;
	return Array.from({ length: 42 }, (e, r) => {
		let i = De(t, r - n);
		return Te(i) ? i : null;
	});
}
function qt(e, t) {
	let n = /* @__PURE__ */ new Date(`${e.slice(0, 7)}-01T00:00Z`);
	if (n.setUTCMonth(n.getUTCMonth() + t), n.getUTCFullYear() < 1 || n.getUTCFullYear() > 9999) return e;
	let r = n.toISOString().slice(0, 7);
	return n.setUTCMonth(n.getUTCMonth() + 1, 0), `${r}-${String(Math.min(Number(e.slice(8)), n.getUTCDate())).padStart(2, "0")}`;
}
function Jt(e, t) {
	if (t === "PageUp" || t === "PageDown") return qt(e, t === "PageUp" ? -1 : 1);
	let n = ((/* @__PURE__ */ new Date(`${e}T00:00Z`)).getUTCDay() + 6) % 7, r = {
		ArrowLeft: -1,
		ArrowRight: 1,
		ArrowUp: -7,
		ArrowDown: 7,
		Home: -n,
		End: 6 - n
	};
	if (!(t in r)) return;
	let i = De(e, r[t]);
	return Te(i) ? i : e;
}
function Yt(e, t) {
	let n = t.filter((t) => t.name === e.name).sort((e, t) => e.id.localeCompare(t.id));
	return e.name + (n.length > 1 ? ` · #${n.findIndex((t) => t.id === e.id) + 1}` : "");
}
function Xt(e, t = []) {
	let n = Yt(e, t), r = e.branch && e.branch !== e.name ? `${n} (${e.branch})` : n;
	return e.environment ? `${r} on ${e.environment.name}` : r;
}
function Zt(e, t) {
	return t && e.find((e) => e.hostId === t.hostId && e.id === t.projectId);
}
function Qt(e, t) {
	return t?.kind === "workspace" ? Zt(e, t)?.workspaces.find((e) => e.id === t.workspaceId) : void 0;
}
function $t(e, t, n) {
	if (n === "other" || n === "none" || n.startsWith("p:")) return {
		...e,
		binding: void 0,
		project: n.startsWith("p:") ? n.slice(2) : "",
		custom: n === "other"
	};
	let r = t.find((e) => $e(e.hostId, e.id) === n);
	if (!r || e.binding && $e(e.binding.hostId, e.binding.projectId) === n) return e;
	let i = {
		kind: "project",
		hostId: r.hostId,
		projectId: r.id,
		projectName: r.name
	};
	return {
		...e,
		custom: !1,
		project: r.name,
		binding: i
	};
}
function en(e, t, n) {
	if (e.binding?.kind !== "project") return e;
	let r = Zt(t, e.binding), i = r?.workspaces.filter((e) => e.kind === "worktree" && e.uniqueId) ?? [], a = i.find((e) => e.id === n) ?? (i.length === 1 ? i[0] : void 0);
	return a && r ? tn(e, t, et(r.hostId, r.id, a.id)) : e;
}
function tn(e, t, n) {
	if (!e.binding || e.custom) return e;
	let { hostId: r, projectId: i, projectName: a } = e.binding, o = {
		kind: "project",
		hostId: r,
		projectId: i,
		projectName: a
	};
	if (!n) return {
		...e,
		binding: o
	};
	let s = Zt(t, o)?.workspaces.find((e) => et(r, i, e.id) === n);
	return s ? {
		...e,
		binding: {
			...o,
			kind: "workspace",
			workspaceId: s.id,
			workspaceName: s.name
		}
	} : e;
}
// src/ui/scope.ts
function nn(e, t) {
	if (t) {
		for (let n of e) if (n.workspaces.some((e) => e.id === t && e.uniqueId)) return et(n.hostId, n.id, t);
	}
}
function rn(e, t, n = "en") {
	let r = N(n);
	if (!t) return r("Not bound");
	let i = Zt(e, t), a = Qt(e, t), o = i ? Yt(i, e.filter((e) => e.hostId === i.hostId)) : t.projectName;
	return t.kind === "project" ? `${o} · ${t.hostId} · ${r("No workspace selected")}` : `${o} / ${a && i ? Yt(a, i.workspaces) : t.workspaceName} · ${t.hostId}`;
}
function an(e, t, n = "en") {
	let r = N(n), i = /* @__PURE__ */ new Map([
		["all", r("All workspaces")],
		["current", r("Current workspace")],
		["unbound", r("Not bound")]
	]);
	for (let t of e) {
		let n = `${Yt(t, e.filter((e) => e.hostId === t.hostId))} · ${t.hostId}`;
		i.set($e(t.hostId, t.id), n);
		for (let e of t.workspaces) i.set(et(t.hostId, t.id, e.id), `${n} / ${Yt(e, t.workspaces)}`);
	}
	for (let { binding: a } of t) {
		if (!a) continue;
		let t = $e(a.hostId, a.projectId);
		i.has(t) || i.set(t, `${a.projectName} · ${a.hostId} · ${a.projectId} (${r("not listed")})`);
		let o = tt(a);
		i.has(o) || i.set(o, rn(e, a, n));
	}
	return i;
}
function on(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = tt(n.binding), r = t.get(e);
		r ? r.push(n) : t.set(e, [n]);
	}
	return t;
}
// src/ui/task-query.ts
function sn(e) {
	return e.todos.filter((t) => Ye(t) === e.prefs.list);
}
function cn(e) {
	let t = e.prefs.scope === "current" ? nn(e.projects, e.focusedWorkspaceId) : e.prefs.scope;
	return sn(e).filter((e) => nt(e, t));
}
function ln(e, t) {
	let { review: n, ...r } = Ut(e, t);
	return r;
}
function un(e) {
	return [.../* @__PURE__ */ new Set([...e.projectLabels, ...Wt(e.todos.filter((e) => !e.binding)).projects.filter((e) => e.key).map((e) => e.label)])].sort((e, t) => e.localeCompare(t));
}
function dn(e, t = "") {
	let n = Wt(sn(e)), { prefs: r } = e, i = n.projects.filter((e) => r.hiddenProjects.includes(e.key)), a = new Set(i.flatMap((e) => [...e.tasks])), o = new Set(r.hiddenPriorities), s = new Set(r.tags.map((e) => e.toLowerCase())), c = n.tags.filter((e) => s.has(e.key)), l = new Set(c.flatMap((e) => [...e.tasks])), u = t.trim().toLowerCase().replace(/^#/, "");
	return {
		projects: n.projects.map((e) => e.label),
		tags: n.tags.map((e) => e.label),
		filtered: r.scope !== "all" || i.length > 0 || o.size > 0 || c.length > 0 || r.due !== "any",
		accepts(e, t) {
			return a.has(e) || o.has(Je(e)) || c.length && !l.has(e) || !fn(e, r.due, t) ? !1 : !u || [
				e.text,
				e.project ?? "",
				...e.tags ?? []
			].some((e) => e.toLowerCase().includes(u));
		}
	};
}
function fn(e, t, n) {
	if (t === "any") return !0;
	let r = Be(e, n);
	return t === "none" ? !r : t === "week" ? r !== void 0 && r !== "later" : r === t;
}
function pn(e, t) {
	switch (t) {
		case "manual": return e.slice();
		case "priority": return Vt(e);
		case "due": return Vt(e).sort((e, t) => Ve(e) - Ve(t));
		case "oldest": return e.slice().sort((e, t) => e.createdAt - t.createdAt);
		case "newest": return e.slice().sort((e, t) => t.createdAt - e.createdAt);
	}
}
function mn(e) {
	return cn(e).filter((t) => {
		if (e.prefs.view === "archived") return t.archivedAt !== void 0;
		if (t.archivedAt !== void 0) return !1;
		switch (e.prefs.view) {
			case "all": return !0;
			case "open": return !t.done;
			case "done": return t.done;
		}
	});
}
function hn(e, t) {
	let n = dn(e, e.search), r = {
		open: [],
		done: []
	};
	for (let i of mn(e)) n.accepts(i, t) && r[i.done ? "done" : "open"].push(i);
	return pn(r.open, e.prefs.sort).concat(pn(r.done, e.prefs.sort));
}
function gn(e, t) {
	if (e.screen === "review") return [];
	if (e.screen === "review-queue") {
		let t = /* @__PURE__ */ new Map();
		for (let n of e.todos) t.set(n.id, (t.get(n.id) ?? 0) + 1);
		return e.todos.filter((e) => t.get(e.id) === 1 && Ze(e));
	}
	let n = hn(e, t);
	if (e.screen === "tasks") return n;
	let r = e.calendar.undated ? void 0 : e.calendar.day;
	return n.filter((e) => Gt(e) === r);
}
function _n(e) {
	if (e.screen === "review-queue") return "review-queue-empty";
	if (e.prefs.scope === "current" && !nn(e.projects, e.focusedWorkspaceId)) return "workspace-unverified";
	if (e.screen === "calendar") return e.calendar.undated ? "undated-empty" : "date-empty";
	let t = cn(e);
	if (e.prefs.scope !== "all" && t.length === 0) return "scope-empty";
	if (e.prefs.view === "archived") return t.some((e) => e.archivedAt !== void 0) ? "filtered" : "archive-empty";
	let n = t.filter((e) => e.archivedAt === void 0);
	return n.length === 0 ? "list-empty" : e.prefs.view === "open" && n.every((e) => e.done) ? "open-empty" : e.prefs.view === "done" && n.every((e) => !e.done) ? "done-empty" : "filtered";
}
function vn(e, t, n, r, i) {
	let a = /* @__PURE__ */ new Set();
	for (let n of t) {
		if (a.has(n.id)) return e.slice();
		a.add(n.id);
	}
	let o = /* @__PURE__ */ new Set();
	for (let t of e) if (a.has(t.id)) {
		if (o.has(t.id)) return e.slice();
		o.add(t.id);
	}
	if (o.size !== a.size) return e.slice();
	let s = new Map(t.map((e) => [e.id, e])), c = s.get(n), l = s.get(r);
	if (!c || !l || n === r || c.done !== l.done) return e.slice();
	let u = [];
	for (let e of t) e.id !== n && (e.id === r && i === "before" && u.push(c), u.push(e), e.id === r && i === "after" && u.push(c));
	let d = 0;
	return e.map((e) => s.has(e.id) ? u[d++] : e);
}
function yn(e, t, n, r) {
	let i = t.findIndex((e) => e.id === n);
	if (i < 0) return e.slice();
	let a = r === "up" ? -1 : 1;
	for (let r = i + a; r >= 0 && r < t.length; r += a) if (t[r].done === t[i].done) return vn(e, t, n, t[r].id, a < 0 ? "before" : "after");
	return e.slice();
}
function bn(e, t) {
	return e.includes(t) ? e.filter((e) => e !== t) : [...e, t];
}
// src/ui/panel-menus.tsx
function xn({ act: e, value: t, text: n, checked: r, radio: i = !1, lead: a, count: o, scope: s, task: c, disabled: l, tabIndex: u }) {
	return /* @__PURE__ */ (0, S.jsxs)(T, {
		className: "menu-item check-item",
		role: i ? "menuitemradio" : "menuitemcheckbox",
		"aria-checked": r,
		act: e,
		value: t,
		scope: s,
		task: c,
		disabled: l,
		tabIndex: u,
		children: [
			/* @__PURE__ */ (0, S.jsx)("span", {
				className: "tick",
				children: r && /* @__PURE__ */ (0, S.jsx)(M, { name: "check" })
			}),
			a,
			/* @__PURE__ */ (0, S.jsx)("span", {
				className: "grow truncate",
				children: n
			}),
			o !== void 0 && /* @__PURE__ */ (0, S.jsx)("span", {
				className: "count",
				children: o
			})
		]
	});
}
function Sn({ state: e }) {
	let t = N(e.prefs.language), n = ee(), r = dn(e), i = [
		{
			id: "projects",
			action: "filter-project",
			title: "Projects",
			items: r.projects.map((n) => ({
				value: n,
				label: n === "" ? t("No project") : n,
				checked: !e.prefs.hiddenProjects.includes(n)
			}))
		},
		{
			id: "priorities",
			action: "filter-priority",
			title: "Priority",
			items: Ue.map((n) => ({
				value: n,
				label: t(qe[n]),
				checked: !e.prefs.hiddenPriorities.includes(n)
			}))
		},
		{
			id: "tags",
			action: "filter-tag",
			title: "Tags",
			items: r.tags.map((t) => ({
				value: t,
				label: "#" + t,
				checked: e.prefs.tags.some((e) => e.toLowerCase() === t.toLowerCase())
			}))
		}
	];
	return /* @__PURE__ */ (0, S.jsxs)(ve, {
		className: "filter-popover",
		role: "dialog",
		label: t("Filter"),
		children: [/* @__PURE__ */ (0, S.jsx)("div", {
			className: "facet-overview",
			role: "status",
			children: t(r.filtered ? "Filter (active)" : "All")
		}), /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "facet-workbench",
			children: [i.filter((e) => e.items.length).map((r) => /* @__PURE__ */ (0, S.jsxs)("fieldset", { children: [
				/* @__PURE__ */ (0, S.jsx)("legend", { children: t(r.title) }),
				/* @__PURE__ */ (0, S.jsx)("div", {
					className: "facet-choices",
					children: r.items.map((e) => /* @__PURE__ */ (0, S.jsxs)("label", { children: [/* @__PURE__ */ (0, S.jsx)("input", {
						type: "checkbox",
						"data-act": r.action,
						"data-value": e.value,
						checked: e.checked,
						onChange: (e) => n?.action(r.action, e.currentTarget)
					}), /* @__PURE__ */ (0, S.jsx)("span", { children: e.label })] }, e.value))
				}),
				/* @__PURE__ */ (0, S.jsxs)("div", {
					className: "facet-tools",
					children: [r.id !== "tags" && /* @__PURE__ */ (0, S.jsx)(T, {
						className: "text-button",
						act: "filter-all",
						value: r.id,
						disabled: r.items.every((e) => e.checked),
						children: t("Select all")
					}), /* @__PURE__ */ (0, S.jsx)(T, {
						className: "text-button",
						act: r.id === "tags" ? "filter-tags-clear" : "filter-none",
						value: r.id,
						disabled: r.id === "tags" ? !e.prefs.tags.length : r.items.every((e) => !e.checked),
						children: t("Clear")
					})]
				})
			] }, r.id)), /* @__PURE__ */ (0, S.jsxs)("fieldset", { children: [/* @__PURE__ */ (0, S.jsx)("legend", { children: t("Due") }), /* @__PURE__ */ (0, S.jsx)("div", {
				className: "facet-choices",
				children: vt.map((r) => /* @__PURE__ */ (0, S.jsxs)("label", { children: [/* @__PURE__ */ (0, S.jsx)("input", {
					type: "radio",
					name: "due-filter",
					"data-act": "filter-due",
					"data-value": r,
					checked: r === e.prefs.due,
					onChange: (e) => n?.action("filter-due", e.currentTarget)
				}), /* @__PURE__ */ (0, S.jsx)("span", { children: t(bt[r]) })] }, r))
			})] })]
		})]
	});
}
function Cn({ state: e }) {
	let t = N(e.prefs.language);
	return /* @__PURE__ */ (0, S.jsxs)(ve, {
		className: "settings-popover",
		children: [/* @__PURE__ */ (0, S.jsx)("div", {
			className: "menu-head",
			children: /* @__PURE__ */ (0, S.jsx)("span", {
				className: "menu-title",
				children: t("Language")
			})
		}), [
			["auto", t("System")],
			["zh-CN", "中文"],
			["en", "English"]
		].map(([t, n]) => /* @__PURE__ */ (0, S.jsx)(xn, {
			act: "settings-language",
			value: t,
			text: n,
			checked: e.prefs.language === t,
			radio: !0
		}, t))]
	});
}
function wn({ state: e }) {
	let t = N(e.prefs.language), n = Dt(e.prefs), r = /* @__PURE__ */ new Map();
	for (let t of e.todos) if (!t.done && t.archivedAt === void 0) {
		let e = t.list ?? "default";
		r.set(e, (r.get(e) ?? 0) + 1);
	}
	return /* @__PURE__ */ (0, S.jsxs)(ve, {
		className: "lists-popover",
		children: [
			/* @__PURE__ */ (0, S.jsx)("div", {
				className: "menu-head",
				children: /* @__PURE__ */ (0, S.jsx)("span", {
					className: "menu-title",
					children: t("Lists")
				})
			}),
			e.prefs.lists.map((t) => /* @__PURE__ */ (0, S.jsx)(xn, {
				act: "list-pick",
				value: t.id,
				text: t.title,
				checked: n.id === t.id,
				radio: !0,
				count: It(e) ? r.get(t.id) ?? 0 : void 0
			}, t.id)),
			/* @__PURE__ */ (0, S.jsx)(ye, {}),
			[{
				action: "list-new",
				name: "plus",
				label: "New list"
			}, {
				action: "title-edit",
				name: "edit",
				label: "Rename this list"
			}].map((e) => /* @__PURE__ */ (0, S.jsxs)(T, {
				className: "menu-item",
				role: "menuitem",
				act: e.action,
				children: [/* @__PURE__ */ (0, S.jsx)(M, {
					name: e.name,
					className: "lead"
				}), /* @__PURE__ */ (0, S.jsx)("span", {
					className: "grow",
					children: t(e.label)
				})]
			}, e.action)),
			n.id !== "default" && /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsx)(ye, {}), e.confirmList ? /* @__PURE__ */ (0, S.jsxs)("div", {
				className: "menu-confirm",
				children: [
					/* @__PURE__ */ (0, S.jsx)("span", {
						className: "grow",
						children: t("Delete \"{title}\" and its {count} to-do(s), including completed and archived?", {
							title: e.confirmList.title,
							count: e.confirmList.todos.length
						})
					}),
					/* @__PURE__ */ (0, S.jsx)(T, {
						className: "text-button",
						act: "list-delete-no",
						children: t("Keep")
					}),
					/* @__PURE__ */ (0, S.jsx)(T, {
						className: "text-button danger",
						act: "list-delete-yes",
						children: t("Delete")
					})
				]
			}) : /* @__PURE__ */ (0, S.jsxs)(T, {
				className: "menu-item danger",
				role: "menuitem",
				act: "list-delete",
				children: [/* @__PURE__ */ (0, S.jsx)(M, {
					name: "trash",
					className: "lead"
				}), /* @__PURE__ */ (0, S.jsx)("span", {
					className: "grow",
					children: t("Delete this list")
				})]
			})] })
		]
	});
}
// src/ui/panel-picker.tsx
function Tn({ state: e, field: t, label: n, name: r = n, value: i, options: a, scope: o, task: s, describedBy: c, disabled: l }) {
	let u = (0, x.useRef)(null), d = (0, x.useId)(), f = `pick-${t}`, p = !l && e.popover === f, m = a.find((e) => e.value === i)?.label ?? "";
	return (0, x.useLayoutEffect)(() => {
		let e = u.current?.querySelector("button"), t = u.current?.querySelector(".picker-popover");
		if (!e || !t) return;
		t.matches(":popover-open") || t.showPopover();
		let n = () => {
			let n = e.getBoundingClientRect(), r = parseFloat(getComputedStyle(t).getPropertyValue("--popover-gap")), i = innerHeight - n.bottom - r - 8, a = n.top - r - 8, o = t.scrollHeight + t.offsetHeight - t.clientHeight, s = o > i && a > i, c = s ? a : i;
			t.style.maxHeight = c < o ? `min(var(--popover-max-height), ${Math.max(0, c)}px)` : "", t.style.top = `${s ? n.top - r - t.offsetHeight : n.bottom + r}px`, t.style.left = `${Math.max(8, Math.min(n.left, innerWidth - t.offsetWidth - 8))}px`;
		};
		return n(), window.addEventListener("resize", n), document.addEventListener("scroll", n, !0), () => {
			window.removeEventListener("resize", n), document.removeEventListener("scroll", n, !0);
		};
	}), /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "form-field",
		children: [/* @__PURE__ */ (0, S.jsx)("span", {
			className: "field-label",
			children: n
		}), /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "anchor picker-anchor",
			ref: u,
			children: [/* @__PURE__ */ (0, S.jsxs)(T, {
				className: "field picker-trigger",
				act: `${f}-toggle`,
				scope: o,
				task: s,
				popup: "menu",
				disabled: l,
				"aria-label": `${r}: ${m}`,
				"aria-describedby": c,
				"aria-haspopup": "menu",
				"aria-expanded": p,
				"aria-controls": p ? d : void 0,
				children: [/* @__PURE__ */ (0, S.jsx)("span", {
					className: "grow scope-value",
					children: m
				}), /* @__PURE__ */ (0, S.jsx)(M, { name: "chevron" })]
			}), p && /* @__PURE__ */ (0, S.jsx)(ve, {
				className: "picker-popover",
				label: r,
				id: d,
				popover: "manual",
				children: a.map((e) => /* @__PURE__ */ (0, S.jsx)(xn, {
					act: f,
					scope: o,
					task: s,
					value: e.value,
					text: e.label,
					checked: e.value === i,
					disabled: e.disabled,
					tabIndex: -1,
					radio: !0
				}, e.value))
			})]
		})]
	});
}
// src/ui/calendar.ts
function En(e, t) {
	let n = N(e.prefs.language), r = xe(e.prefs.language, typeof document > "u" ? "en" : navigator.language), { day: i, undated: a } = e.calendar, o = new Intl.DateTimeFormat(r, {
		dateStyle: "full",
		timeZone: "UTC"
	}), s = new Intl.DateTimeFormat(r, {
		weekday: "short",
		timeZone: "UTC"
	}), c = new Intl.DateTimeFormat(r, {
		month: "long",
		year: "numeric",
		timeZone: "UTC"
	}).format(/* @__PURE__ */ new Date(`${i}T00:00Z`)), l = /* @__PURE__ */ new Map();
	for (let n of hn(e, t)) {
		let e = Gt(n);
		l.set(e, (l.get(e) ?? 0) + 1);
	}
	let u = Ee(t), d = Array.from({ length: 7 }, (e, t) => `<span class="calendar-weekday" aria-hidden="true">${D(s.format(/* @__PURE__ */ new Date(`${De("2026-11-16", t)}T00:00Z`)))}</span>`).join(""), f = Kt(i).map((e) => {
		if (!e) return "<span class=\"calendar-day\" aria-hidden=\"true\"></span>";
		let t = l.get(e) ?? 0, r = `${o.format(/* @__PURE__ */ new Date(`${e}T00:00Z`))} · ${n("{count} tasks", { count: t })}`;
		return `<button class="calendar-day${e.slice(0, 7) === i.slice(0, 7) ? "" : " adjacent-month"}" type="button" data-act="calendar-day" data-value="${e}" aria-label="${D(r)}" aria-pressed="${!a && e === i}" data-calendar-day="${e}" ${e === u ? "aria-current=\"date\"" : ""} tabindex="${e === i ? 0 : -1}"><span>${Number(e.slice(8))}</span><span class="calendar-count" aria-hidden="true">${t || ""}</span></button>`;
	}).join(""), p = l.get(a ? void 0 : i) ?? 0, m = a ? n("No deadline") : i, h = e.draft.text.trim() || e.draft.deadline.kind !== "none" ? "Continue draft" : a ? "Add without a deadline" : "Add on this date";
	return {
		panel: `<section class="calendar-panel" aria-label="${n("Calendar")}"><div class="calendar-toolbar"><h2 aria-live="polite">${D(c)}</h2><button class="text-button" type="button" data-act="calendar-today">${n("Today")}</button><button class="icon-button" type="button" data-act="calendar-month" data-value="-1" aria-label="${n("Previous month")}" ${qt(i, -1) === i ? "disabled" : ""}>‹</button><button class="icon-button" type="button" data-act="calendar-month" data-value="1" aria-label="${n("Next month")}" ${qt(i, 1) === i ? "disabled" : ""}>›</button><button class="icon-button" type="button" data-act="calendar-panel-toggle" aria-label="${n("Collapse calendar")}">${ge("chevron")}</button></div><p class="calendar-hint">${n("Deadlines · current filters")}</p><div class="calendar-grid" role="group" aria-label="${D(c)}">${d}${f}</div><button class="button calendar-undated" type="button" data-act="calendar-undated" aria-pressed="${a}">${n("No deadline")} · ${l.get(void 0) ?? 0}</button></section>`,
		agendaHeader: `<div class="calendar-agenda-header"><h2 aria-live="polite">${D(m)} · ${n("{count} tasks", { count: p })}</h2><button class="button" type="button" data-act="calendar-add">${n(h)}</button></div>`
	};
}
// src/core/todo-changes.ts
var Dn = [[
	"project",
	"binding",
	"removedTarget"
], [
	"due",
	"deadlineAt",
	"remindBeforeMinutes"
]];
function On(e) {
	return [.../* @__PURE__ */ new Set([...e, ...Dn.flatMap((t) => t.some((t) => e.includes(t)) ? t : [])])];
}
function kn(e, t, n = e) {
	let r = [.../* @__PURE__ */ new Set([...Object.keys(n), ...Object.keys(t)])].filter((e) => e !== "id").filter((e) => Object.hasOwn(n, e) !== Object.hasOwn(t, e) || !jn(n[e], t[e]));
	if (r.length === 0) return;
	let i = Mn(n, On(r)), a = Object.fromEntries(r.filter((e) => Object.hasOwn(t, e)).map((e) => [e, t[e]]));
	return {
		kind: "patch",
		id: e.id,
		expected: i,
		set: a,
		unset: r.filter((e) => !Object.hasOwn(t, e))
	};
}
function An(e) {
	return Array.isArray(e) ? `[${e.map(An).join(",")}]` : e && typeof e == "object" ? `{${Object.entries(e).sort(([e], [t]) => e.localeCompare(t)).map(([e, t]) => `${JSON.stringify(e)}:${An(t)}`).join(",")}}` : JSON.stringify(e);
}
function jn(e, t) {
	return An(e) === An(t);
}
function Mn(e, t) {
	let n = {};
	for (let r of t) n[r] = Object.hasOwn(e, r) ? {
		exists: !0,
		value: e[r]
	} : { exists: !1 };
	return n;
}
// src/core/review.ts
var Nn = [
	"all",
	"created",
	"completed",
	"review",
	"agent"
], Pn = {
	all: "Recorded events",
	created: "Created tasks",
	completed: "Completion events",
	review: "Human reviews",
	agent: "Agent activity",
	overdue: "Overdue now"
}, Fn = "History may be incomplete. Only retained events are included; earlier unrecorded work is not reconstructed.";
function In(e, t) {
	if (!Te(e) || t !== "day" && t !== "week") throw Error("Invalid review period.");
	let n = ((/* @__PURE__ */ new Date(`${e}T00:00Z`)).getUTCDay() + 6) % 7, r = t === "week" ? De(e, -n) : e, i = De(r, t === "week" ? 7 : 1), a = (/* @__PURE__ */ new Date(`${r}T00:00:00`)).getTime(), o = (/* @__PURE__ */ new Date(`${i}T00:00:00`)).getTime();
	if (!Te(r) || !Te(i) || !P(a) || !P(o) || a >= o) throw Error("Invalid review period.");
	return {
		mode: t,
		start: r,
		end: i,
		from: a,
		to: o
	};
}
function Ln(e, t) {
	return e.filter((e) => t === "all" || (t === "review" ? e.kind === "review_decided" : t === "agent" ? e.actor === "agent" || [
		"agent_linked",
		"agent_unlinked",
		"agent_state",
		"review_requested",
		"launch_recorded"
	].includes(e.kind) : e.kind === t));
}
function Rn(e, t, n, r) {
	if (e.from !== t.from || e.to !== t.to) throw Error("Review snapshot does not match the selected period.");
	let i = e.activity.filter((e) => e.list === n.list.id && nt(e, n.scope.id)), a = Object.fromEntries(Nn.map((e) => {
		let t = Ln(i, e);
		return [e, {
			events: t.length,
			tasks: new Set(t.map((e) => e.todoId)).size
		}];
	})), o = e.todos.filter((t) => Ye(t) === n.list.id && nt(t, n.scope.id) && !t.done && t.archivedAt === void 0 && Be(t, e.at) === "overdue");
	return {
		format: "taskharbor-review",
		version: 1,
		period: t,
		timezone: r,
		generatedAt: e.at,
		historyComplete: !1,
		...n,
		metrics: a,
		activity: i,
		overdue: o
	};
}
function zn(e) {
	return e.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replace(/[\\`*_[\]{}()|#!]/g, "\\$&").replace(/[\r\n]+/g, " ");
}
function Bn(e, t) {
	let n = N(t), r = [
		`# TaskHarbor · ${n(e.period.mode === "week" ? "Weekly review" : "Daily review")}`,
		"",
		`${n("Period")}: [${e.period.start}, ${e.period.end}) · ${e.timezone}`,
		`${n("List")}: ${zn(e.list.title)} (${zn(e.list.id)})`,
		`${n("Scope")}: ${zn(e.scope.label)} (${zn(e.scope.id)})`,
		`${n("Snapshot at")}: ${new Date(e.generatedAt).toISOString()}`,
		"",
		n(Fn),
		"",
		...Nn.map((t) => `- ${n(Pn[t])}: ${e.metrics[t].events} ${n("events")} · ${e.metrics[t].tasks} ${n("distinct tasks")}`),
		`- ${n("Overdue now")}: ${e.overdue.length} (${n("Current snapshot, not historical overdue")})`,
		"",
		`## ${n("Event sources")}`,
		"",
		`| ${n("Time")} (UTC) | ${n("Event")} | ${n("Task")} | ${n("Actor")} | ${n("Target")} | ${n("Details")} | ID |`,
		"| --- | --- | --- | --- | --- | --- | --- |"
	];
	for (let t of e.activity) {
		let e = t.binding ? JSON.stringify(t.binding) : "", i = [
			t.detail,
			t.agent ? JSON.stringify(t.agent) : "",
			t.roundAt === void 0 ? "" : new Date(t.roundAt).toISOString()
		].filter(Boolean).join(" · ");
		r.push(`| ${new Date(t.at).toISOString()} | ${n(t.kind.replaceAll("_", " "))} | ${zn(t.title)} (${zn(t.todoId)}) | ${n(t.actor)} | ${zn(e)} | ${zn(i)} | ${zn(t.id)} |`);
	}
	r.push("", `## ${n("Overdue now")}`, "", n("Current snapshot, not historical overdue"), "");
	for (let t of e.overdue) r.push(`- ${zn(Ht(t))} (${zn(t.id)}) · ${t.deadlineAt === void 0 ? t.due : new Date(t.deadlineAt).toISOString()}`);
	return r.join("\n") + "\n";
}
// src/ui/review.ts
function Vn(e) {
	let t = e.review.data;
	return an(e.projects, t.status === "ready" ? [...t.snapshot.todos, ...t.snapshot.activity] : e.todos, e.prefs.language);
}
function Hn(e) {
	let t = e.review.data;
	if (t.status !== "ready") return;
	let n = e.prefs.scope === "current" ? nn(e.projects, e.focusedWorkspaceId) : e.prefs.scope;
	if (!n) return;
	let r = N(e.prefs.language), i = Vn(e).get(n) ?? `${r("Not listed")} · ${n}`;
	return Rn(t.snapshot, t.period, {
		list: Dt(e.prefs),
		scope: {
			id: n,
			label: i
		}
	}, t.timezone);
}
function Un(e) {
	let t = N(e.prefs.language), n = xe(e.prefs.language, typeof navigator > "u" ? "en" : navigator.language), { mode: r, data: i, metric: a, limit: o } = e.review, s = Hn(e), c = i.status === "loading" || i.status === "idle", l = i.status === "error" ? `<div role="alert"><button class="text-button" type="button" data-act="review-refresh">${t("Retry")}</button><p class="review-diagnostic" tabindex="0">${D(t("Could not load review: {error}", { error: i.message }))}</p></div>` : !s && !c ? `<p role="alert">${t("Orca cannot verify the current workspace. Choose a workspace or clear the scope.")}</p>` : "", u = `<div class="review-export"><button class="button" data-act="review-export" data-value="md" type="button" ${s ? "" : "disabled"}>${t("Export as Markdown")}</button><button class="button" data-act="review-export" data-value="json" type="button" ${s ? "" : "disabled"}>${t("Export report JSON")}</button></div>`;
	if (!s) return `${l}${c ? `<p role="status">${t("Loading review…")}</p>` : ""}${u}`;
	let d = (e) => new Date(e).toLocaleString(n, { timeZone: s.timezone }), f = Nn.map((e) => `<button class="review-metric" data-act="review-metric" data-value="${e}" type="button" aria-pressed="${a === e}"><span>${t(Pn[e])}</span><strong>${s.metrics[e].events}</strong><small>${t("{count} distinct tasks", { count: s.metrics[e].tasks })}</small></button>`).join(""), p = `<p class="review-summary">${t("Created {created} · Completed {completed} · Human reviews {review} · Agent activity {agent} · Overdue now {overdue}", {
		created: s.metrics.created.events,
		completed: s.metrics.completed.events,
		review: s.metrics.review.events,
		agent: s.metrics.agent.events,
		overdue: s.overdue.length
	})}</p>`, m = `<button class="review-metric" data-act="review-metric" data-value="overdue" type="button" aria-pressed="${a === "overdue"}"><span>${t("Overdue now")}</span><strong>${s.overdue.length}</strong><small>${t("Current snapshot, not historical overdue")}</small></button>`, h = a === "overdue" ? [] : Ln(s.activity, a), g = a === "overdue" ? s.overdue.slice(0, o).map((e) => `<li><strong>${D(e.text.split("\n")[0])}</strong><div>${D(e.deadlineAt === void 0 ? e.due ?? "" : d(e.deadlineAt))}</div><small>${D(e.id)}</small></li>`).join("") : h.slice(0, o).map((e) => `<li><details><summary><strong>${D(e.title)}</strong><span>${D(t(e.kind.replaceAll("_", " ")))} · ${D(d(e.at))}</span></summary><dl><dt>ID</dt><dd>${D(e.id)}</dd><dt>${t("Task")}</dt><dd>${D(e.todoId)}</dd><dt>${t("Actor")}</dt><dd>${t(e.actor)}</dd><dt>${t("Target")}</dt><dd>${D(e.binding ? JSON.stringify(e.binding) : t("Not bound"))}</dd>${e.detail ? `<dt>${t("Details")}</dt><dd>${D(e.detail)}</dd>` : ""}${e.agent ? `<dt>Agent</dt><dd>${D(JSON.stringify(e.agent))}</dd>` : ""}${e.roundAt === void 0 ? "" : `<dt>${t("Agent round")}</dt><dd>${D(d(e.roundAt))}</dd>`}</dl></details></li>`).join(""), _ = a === "overdue" ? s.overdue.length : h.length;
	return `<div class="review-heading"><h2>${t(r === "day" ? "Daily review" : "Weekly review")} · ${s.period.start} — ${s.period.end}</h2>${p}</div><p class="review-notice">${t(Fn)}</p>${u}<div class="review-metrics">${f}${m}</div><h3>${t(Pn[a])} · ${_}</h3><p class="review-hint">${t("Select a metric, then expand an event to inspect its source.")}</p><ul class="review-sources">${g || `<li>${t("No recorded sources in this selection.")}</li>`}</ul>${_ > o ? `<button class="button" data-act="review-more" type="button">${t("More sources")}</button>` : ""}`;
}
// src/ui/scope-markup.ts
function Wn(e, t) {
	let n = N(e.prefs.language), r = e.prefs.scope, i = t ?? an(e.projects, sn(e), e.prefs.language), a = e.popover === "pick-scope";
	i.has(r) || i.set(r, `${n("Not listed")} · ${r}`);
	let o = i.get(r) ?? "", s = (e, t) => `<button class="menu-item check-item" type="button" role="menuitemradio" tabindex="-1" aria-checked="${e === r}" data-act="pick-scope" data-value="${D(e)}"><span class="tick">${e === r ? ge("check") : ""}</span><span class="grow truncate">${D(t)}</span></button>`, c = [];
	for (let e of [
		"all",
		"current",
		"unbound"
	]) i.has(e) && c.push(s(e, i.get(e) ?? ""));
	let l = e.projects.filter((e) => i.has($e(e.hostId, e.id)));
	if (l.length > 0) {
		c.push("<div class=\"menu-rule\"></div>");
		for (let e of l) {
			let t = $e(e.hostId, e.id);
			i.has(t) && c.push(s(t, i.get(t) ?? ""));
			for (let t of e.workspaces) {
				let n = et(e.hostId, e.id, t.id);
				i.has(n) && c.push(s(n, i.get(n) ?? ""));
			}
		}
	}
	let u = /* @__PURE__ */ new Set([
		...l.flatMap((e) => [$e(e.hostId, e.id), ...e.workspaces.map((t) => et(e.hostId, e.id, t.id))]),
		"all",
		"current",
		"unbound"
	]), d = [...i.keys()].filter((e) => !u.has(e));
	if (d.length > 0) {
		c.push("<div class=\"menu-rule\"></div>");
		for (let e of d) c.push(s(e, i.get(e) ?? ""));
	}
	return `<div class="scope-bar anchor picker-anchor">
    <label class="form-field"><span class="field-label">${n("Scope")}</span>
      <button class="field picker-trigger" type="button" data-act="pick-scope-toggle" aria-haspopup="menu" aria-expanded="${a}" aria-label="${D(`${n("Workspace scope")}: ${o}`)}"><span class="grow scope-value">${D(o)}</span>${ge("chevron")}</button>
    </label>
    ${dn(e).filtered || e.search ? `<button class="text-button" type="button" data-act="clear-filters">${n("Clear filters")}</button>` : ""}
    ${a ? `<div class="popover picker-popover" role="menu" aria-label="${D(n("Workspace scope"))}">${c.join("")}</div>` : ""}
  </div>`;
}
// src/ui/launch.ts
function Gn(e, t) {
	let n = e.todos.findIndex((e) => e.id === t);
	return e.todos.some((e, r) => r > n && e.id === t);
}
function Kn(e, t) {
	let n = N(e.prefs.language), r = e.launches.filter((e) => e.todoId === t.id), i = r.find((e) => e.state === "unknown"), a = r.reduce((e, t) => t.receipt && (!e || t.receipt.at > e.at) ? t.receipt : e, void 0), o = t.launch ?? a;
	if (!r.length && !o || Gn(e, t.id)) return "";
	let s = xe(e.prefs.language, typeof navigator > "u" ? "en" : navigator.language), c = r.length ? `<div class="binding-line launch-history">${n(r.length === 1 ? "Started once" : "Started {count} times", { count: r.length })}${a ? ` · ${D(n("Latest {time}", { time: new Date(a.at).toLocaleString(s) }))}` : ""}</div>` : "", l = !i && r.at(-1)?.state === "failed" ? r.at(-1) : void 0, u = l ? `<div class="binding-line">${D(l.message)}</div>` : "";
	return !i && !o ? c + u : c + u + `<div class="binding-line">${i ? n("Launch outcome unknown — inspect the target before another launch.") : o.outcome.kind === "structured" ? `${n("Chat session")}: ${D(o.outcome.sessionId)} · ${n("Prompt")}: ${D(o.promptOutcome)}` : `${n("Terminal handle")}: ${D(o.outcome.handle)} · ${n("Prompt")}: ${D(o.promptOutcome)}`}<button class="text-button" type="button" data-act="launch-location" data-id="${D(t.id)}">${n("Open launch workspace")}</button></div>`;
}
// src/ui/task-actions.ts
var qn = [
	{
		id: "launch",
		label: "New Agent conversation",
		icon: "agent"
	},
	{
		id: "edit",
		label: "Edit",
		icon: "edit"
	},
	{
		id: "jump",
		label: "Open project",
		icon: "external"
	},
	{
		id: "move-up",
		label: "Move up",
		icon: "up"
	},
	{
		id: "move-down",
		label: "Move down",
		icon: "down"
	},
	{
		id: "move-list",
		label: "Move to list…",
		icon: "move"
	},
	{
		id: "archive",
		label: "Archive",
		icon: "archive"
	},
	{
		id: "restore",
		label: "Restore",
		icon: "undo"
	},
	{
		id: "delete",
		label: "Delete",
		icon: "trash"
	}
], Jn = {
	launch: !1,
	edit: !1,
	jump: !1,
	"move-up": !1,
	"move-down": !1,
	"move-list": !1,
	archive: !1,
	restore: !1,
	delete: !1
};
function Yn(e, t) {
	if (!t) return Jn;
	let n = t.archivedAt !== void 0;
	return {
		launch: !n && !t.done,
		edit: !n,
		jump: Qt(e.projects, t.binding)?.uniqueId === !0,
		"move-up": !n,
		"move-down": !n,
		"move-list": !n && e.prefs.lists.some((e) => e.id !== (t.list ?? "default")),
		archive: !n,
		restore: n,
		delete: !0
	};
}
function Xn(e, t, n) {
	let r = Yn(e, t), i = new Set(n);
	return qn.filter(({ id: e }) => r[e] && !i.has(e)).map((e) => ({ ...e }));
}
function Zn(e, t, n) {
	let r = qn.find((e) => e.id === n);
	return !r || Yn(e, t)[r.id];
}
// src/ui/task-card-model.ts
function Qn(e, t, n) {
	return JSON.stringify([
		e,
		t,
		n
	]);
}
function $n(e) {
	if (e.length > 480) return !0;
	let t = 0;
	for (let n of e) if (n === "\n" && ++t === 8) return !0;
	return !1;
}
function er(e) {
	let t = e.agent, n = Ze(e) ? "pending" : !e.done && t?.review?.status === "changes_requested" && t.review.at === t.outcomeAt ? "changes" : void 0, r = Je(e), i = k(e.text), a = i.total > 0 ? i : void 0, o = t ? {
		title: t.title,
		...t.state && (t.state !== "done" || t.started) ? { state: t.state } : {},
		...t.outcome ? { outcome: t.outcome } : {},
		...n ? { review: n } : {}
	} : void 0, s = r !== "none" || a || o ? {
		...r === "none" ? {} : { priority: r },
		...a ? { checklist: a } : {},
		...o ? { agent: o } : {}
	} : void 0, c = e.binding ? void 0 : e.project, l = e.tags ?? [];
	return {
		status: s,
		association: c || l.length ? {
			...c ? { project: c } : {},
			tags: l
		} : void 0,
		audit: {
			createdAt: e.createdAt,
			fromAgent: e.origin === "agent"
		}
	};
}
function tr(e, t) {
	let n = t.archivedAt !== void 0, r = Ze(t), i = e.row?.id === t.id ? e.row : null, a = Ht(t), o = !t.done && !n ? r && t.agent ? {
		kind: "review",
		link: ht(t.agent),
		reviewAt: r.at
	} : { kind: "launch" } : void 0, s = o ? o.kind === "launch" ? ["launch", "edit"] : ["edit"] : [], c = i?.kind === "menu" ? Xn(e, t, s) : [];
	return {
		title: a,
		archived: n,
		review: r,
		folded: $n(t.text) && !e.expanded.includes(t.id),
		className: [
			"row",
			`priority-${Je(t)}`,
			r && "needs-review",
			t.done && "done",
			n && "archived",
			i && "active"
		].filter(Boolean).join(" "),
		action: i,
		showDoneControl: !n && (t.done || t.completionPolicy !== "review_required"),
		command: o,
		menu: c,
		details: er(t)
	};
}
// src/ui/task-card.tsx
function nr(e, t, n = "en") {
	let r = Math.floor((t - e) / 6e4), i = N(n);
	if (r < 1) return i("now");
	for (let [e, t, n] of [
		[
			60,
			1,
			"{count}m ago"
		],
		[
			1440,
			60,
			"{count}h ago"
		],
		[
			43200,
			1440,
			"{count}d ago"
		]
	]) if (r < e) return i(n, { count: Math.floor(r / t) });
	return new Date(e).toLocaleDateString(xe(n, typeof navigator > "u" ? "en" : navigator.language));
}
function rr({ task: e, now: t, language: n }) {
	let r = N(n);
	if (e.deadlineAt === void 0 && !e.due) return null;
	let i = !e.done && e.archivedAt === void 0, a = i ? Be(e, t) : void 0, o = i && Ie(e, t), s = xe(n, typeof document > "u" ? "en" : navigator.language), c = e.due ?? "";
	if (e.deadlineAt !== void 0) {
		let [n, i] = Oe(e.deadlineAt).split("T");
		c = `${n === Ee(t) ? r("Today") : n} ${i} · ${F(e.deadlineAt)}`, a === "overdue" ? c += ` · ${r("Overdue")}` : o && (c += ` · ${r("Due soon")}`);
	} else e.due && i && (c = He(e.due, Ee(t), s));
	let l = `meta-item due${a ? ` due-${a}` : ""}${o ? " due-reminder" : ""}`, u = /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "calendar" }), c] });
	return e.archivedAt === void 0 ? /* @__PURE__ */ (0, S.jsx)(T, {
		className: l,
		act: "edit-deadline",
		task: e.id,
		title: r("Edit deadline"),
		children: u
	}) : /* @__PURE__ */ (0, S.jsx)("span", {
		className: l,
		children: u
	});
}
function ir({ state: e, task: t }) {
	let n = N(e.prefs.language), r = t.binding;
	if (!r) return t.removedTarget ? /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "binding-line",
		title: t.removedTarget.path,
		children: [
			n("Previous target"),
			": ",
			t.removedTarget.binding.projectName,
			" › ",
			t.removedTarget.binding.workspaceName,
			" · ",
			t.removedTarget.binding.hostId,
			" · ",
			n("removed")
		]
	}) : null;
	let i = Zt(e.projects, r), a = Qt(e.projects, r), o = `${i?.name ?? r.projectName}${r.kind === "workspace" ? ` › ${a?.name ?? r.workspaceName}` : ""}${r.hostId === "local" ? "" : ` · ${r.hostId}`}`;
	if (a?.uniqueId) return /* @__PURE__ */ (0, S.jsx)(T, {
		className: "binding-line",
		act: "jump",
		task: t.id,
		title: a.path,
		children: o
	});
	let s = !i || r.kind === "workspace" && !a ? "not listed" : a ? "cannot open by ID" : "No workspace selected";
	return /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "binding-line",
		children: [
			o,
			" · ",
			n(s)
		]
	});
}
function ar({ details: e, now: t, language: n, filterTags: r }) {
	let i = N(n), { status: a, association: o, audit: s } = e;
	return /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "task-facts",
		children: [
			a && /* @__PURE__ */ (0, S.jsxs)("div", {
				className: "meta task-status",
				children: [
					a.priority && /* @__PURE__ */ (0, S.jsx)("span", {
						className: `meta-item priority-text priority-${a.priority}`,
						children: i(qe[a.priority])
					}),
					a.checklist && /* @__PURE__ */ (0, S.jsxs)("label", {
						className: "meta-item progress",
						children: [/* @__PURE__ */ (0, S.jsx)("progress", {
							value: a.checklist.done,
							max: a.checklist.total,
							"aria-label": i("Checklist progress"),
							title: i("{done} of {total} done", a.checklist)
						}), /* @__PURE__ */ (0, S.jsxs)("span", { children: [
							a.checklist.done,
							"/",
							a.checklist.total
						] })]
					}),
					a.agent && /* @__PURE__ */ (0, S.jsxs)("span", {
						className: `meta-item agent${a.agent.state ? ` agent-${a.agent.state}` : ""}`,
						title: i("Sent to {name}", { name: a.agent.title }),
						children: [
							/* @__PURE__ */ (0, S.jsx)("span", {
								className: "truncate",
								children: a.agent.title
							}),
							a.agent.state && /* @__PURE__ */ (0, S.jsx)("span", {
								className: "agent-state agent-state-label",
								children: i({
									working: "working",
									blocked: "needs you",
									waiting: "waiting",
									done: "finished",
									gone: "closed"
								}[a.agent.state])
							}),
							a.agent.outcome && /* @__PURE__ */ (0, S.jsx)("span", {
								className: `agent-state agent-result agent-result-${a.agent.outcome}`,
								children: i("Result: " + a.agent.outcome)
							}),
							a.agent.review === "pending" && /* @__PURE__ */ (0, S.jsx)("span", {
								className: "agent-state agent-review agent-review-pending",
								children: i("Needs review")
							}),
							a.agent.review === "changes" && /* @__PURE__ */ (0, S.jsx)("span", {
								className: "agent-state agent-review agent-review-changes",
								children: i("Needs changes")
							})
						]
					})
				]
			}),
			o && /* @__PURE__ */ (0, S.jsxs)("div", {
				className: "meta task-context",
				children: [o.project && /* @__PURE__ */ (0, S.jsxs)("span", {
					className: "meta-item",
					title: i("Text label (not bound)"),
					children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "folder" }), /* @__PURE__ */ (0, S.jsx)("span", {
						className: "truncate",
						children: o.project
					})]
				}), o.tags.map((e, t) => r ? /* @__PURE__ */ (0, S.jsxs)(T, {
					className: "chip",
					act: "tag",
					value: e,
					title: i("Show only #{tag}", { tag: e }),
					children: ["#", e]
				}, `${e}:${t}`) : /* @__PURE__ */ (0, S.jsxs)("span", {
					className: "chip",
					children: ["#", e]
				}, `${e}:${t}`))]
			}),
			/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "meta task-audit",
				children: [/* @__PURE__ */ (0, S.jsx)("span", { children: nr(s.createdAt, t, n) }), s.fromAgent && /* @__PURE__ */ (0, S.jsx)("span", {
					title: i("Added through the agent inbox"),
					children: i("from an agent")
				})]
			})
		]
	});
}
function or({ task: e, state: t, model: n }) {
	let r = N(t.prefs.language), i = n.command;
	if (!i) return null;
	let a = i.kind === "review" && t.reviewSubmitting.includes(Qn(e.id, i.link.sentAt, i.reviewAt));
	return /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "record-commands",
		children: [i.kind === "review" ? /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [[[
			"review-accept",
			"Accept and complete",
			"primary"
		], [
			"review-changes",
			"Needs changes",
			"ghost"
		]].map(([t, n, o]) => /* @__PURE__ */ (0, S.jsx)(T, {
			className: `button ${o}`,
			act: t,
			task: e.id,
			disabled: a,
			"data-terminal-id": i.link.terminalId,
			"data-session-id": i.link.sessionId,
			"data-host-id": i.link.hostId,
			"data-workspace-id": i.link.workspaceId,
			"data-environment-id": i.link.environmentId ?? "",
			"data-sent-at": i.link.sentAt,
			"data-review-at": i.reviewAt,
			children: r(a ? "Submitting…" : n)
		}, t)), a && /* @__PURE__ */ (0, S.jsx)("span", {
			role: "status",
			children: r("Submitting review…")
		})] }) : /* @__PURE__ */ (0, S.jsxs)(T, {
			className: "text-button",
			act: "launch",
			task: e.id,
			"aria-label": r("New Agent conversation for \"{title}\"", { title: n.title }),
			children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "agent" }), r("New Agent conversation")]
		}), /* @__PURE__ */ (0, S.jsxs)(T, {
			className: "text-button task-edit",
			act: "edit",
			task: e.id,
			children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "edit" }), r("Edit")]
		})]
	});
}
function sr({ state: e, task: t, model: n }) {
	let r = N(e.prefs.language), i = n.action;
	if (!i || i.kind !== "move" && i.kind !== "delete") return null;
	let a = (0, x.useRef)(null);
	(0, x.useLayoutEffect)(() => {
		a.current?.querySelector(i.kind === "move" ? ".picker-trigger" : "[data-act=\"row-close\"]")?.focus({ preventScroll: !0 });
	}, [i.kind, t.id]);
	let o = e.prefs.lists.filter((e) => e.id !== (t.list ?? "default")), s = i.kind === "move" && o.some((e) => e.id === i.destination) ? i.destination : "", c = i.kind === "delete" ? i.before : t;
	return /* @__PURE__ */ (0, S.jsxs)("section", {
		ref: a,
		className: "record-operation",
		"aria-label": r(i.kind === "move" ? "Move to list" : "Delete"),
		children: [
			/* @__PURE__ */ (0, S.jsxs)("header", { children: [/* @__PURE__ */ (0, S.jsx)("strong", { children: r(i.kind === "move" ? "Move to list" : "Delete") }), /* @__PURE__ */ (0, S.jsx)(T, {
				className: "text-button",
				act: "row-close",
				children: r("Keep")
			})] }),
			/* @__PURE__ */ (0, S.jsx)("p", {
				className: "operation-subject",
				children: c.text
			}),
			i.kind === "move" ? /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsx)(Tn, {
				state: e,
				field: "move-destination",
				task: t.id,
				label: r("Lists"),
				name: r("Move to list"),
				value: s,
				options: [{
					value: "",
					label: r("Move to list")
				}, ...o.map((e) => ({
					value: e.id,
					label: e.title
				}))]
			}), /* @__PURE__ */ (0, S.jsx)(T, {
				className: "button primary",
				act: "move-to",
				task: t.id,
				value: s,
				disabled: !s,
				children: r("Move to list")
			})] }) : /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsx)("p", { children: r("Delete this to-do?") }), /* @__PURE__ */ (0, S.jsx)(T, {
				className: "button danger",
				act: "delete-yes",
				task: c.id,
				children: r("Delete")
			})] })
		]
	});
}
function cr({ state: e, task: t, now: n }) {
	let r = N(e.prefs.language), i = tr(e, t), a = e.screen === "review-queue", o = Ye(t), s = a ? e.prefs.lists.find((e) => e.id === o)?.title ?? o : void 0;
	return /* @__PURE__ */ (0, S.jsxs)("li", {
		className: i.className,
		"data-id": t.id,
		children: [
			/* @__PURE__ */ (0, S.jsxs)("header", {
				className: "record-toolbar",
				children: [i.showDoneControl && /* @__PURE__ */ (0, S.jsx)(_e, {
					act: "done",
					task: t.id,
					name: t.done ? "undo" : "check",
					label: r(t.done ? "Reopen \"{title}\"" : "Mark done \"{title}\"", { title: i.title })
				}), /* @__PURE__ */ (0, S.jsxs)("div", {
					className: "record-actions",
					children: [
						/* @__PURE__ */ (0, S.jsx)(or, {
							task: t,
							state: e,
							model: i
						}),
						/* @__PURE__ */ (0, S.jsxs)("div", {
							className: "anchor record-menu",
							children: [/* @__PURE__ */ (0, S.jsx)(_e, {
								act: "menu",
								popup: "menu",
								task: t.id,
								name: "more",
								label: r("Actions for \"{title}\"", { title: i.title }),
								"aria-expanded": i.action?.kind === "menu",
								"aria-haspopup": "menu"
							}), i.action?.kind === "menu" && /* @__PURE__ */ (0, S.jsx)(ve, {
								className: "row-popover",
								children: i.menu.map((e) => /* @__PURE__ */ (0, S.jsxs)(T, {
									className: "menu-item" + (e.id === "delete" ? " danger" : ""),
									role: "menuitem",
									act: e.id,
									task: t.id,
									children: [/* @__PURE__ */ (0, S.jsx)(M, {
										name: e.icon,
										className: "lead"
									}), /* @__PURE__ */ (0, S.jsx)("span", {
										className: "grow",
										children: r(e.label)
									})]
								}, e.id))
							})]
						}),
						!i.archived && !a && /* @__PURE__ */ (0, S.jsx)("span", {
							className: "grip",
							draggable: !0,
							role: "button",
							tabIndex: 0,
							"data-drag": t.id,
							title: r("Drag to re-order (or focus and press ↑ ↓)"),
							"aria-label": r("Re-order \"{title}\": drag, or press the up and down arrow keys", { title: i.title }),
							children: /* @__PURE__ */ (0, S.jsx)(M, { name: "grip" })
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "record-body",
				children: [/* @__PURE__ */ (0, S.jsx)(E, {
					className: "md" + (i.folded ? " folded" : ""),
					html: ce(t.text, {
						boxId: t.id,
						readOnly: i.archived
					}),
					body: !0,
					editTask: i.archived ? void 0 : t.id
				}), $n(t.text) && /* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button fold-toggle",
					act: "fold",
					task: t.id,
					children: r(i.folded ? "Show more" : "Show less")
				})]
			}),
			/* @__PURE__ */ (0, S.jsxs)("section", {
				className: "record-facts",
				children: [
					s && /* @__PURE__ */ (0, S.jsx)("div", {
						className: "meta",
						"data-source-list": o,
						children: r("List: {title}", { title: s })
					}),
					/* @__PURE__ */ (0, S.jsx)(rr, {
						task: t,
						now: n,
						language: e.prefs.language
					}),
					/* @__PURE__ */ (0, S.jsx)(ir, {
						state: e,
						task: t
					}),
					/* @__PURE__ */ (0, S.jsx)(E, { html: Kn(e, t) }),
					i.review && t.acceptance && /* @__PURE__ */ (0, S.jsxs)("details", {
						className: "acceptance-summary",
						children: [/* @__PURE__ */ (0, S.jsx)("summary", { children: r("Acceptance criteria") }), /* @__PURE__ */ (0, S.jsx)(E, {
							className: "md",
							html: ce(t.acceptance, { readOnly: !0 }),
							body: !0
						})]
					}),
					/* @__PURE__ */ (0, S.jsx)(ar, {
						details: i.details,
						now: n,
						language: e.prefs.language,
						filterTags: !a
					})
				]
			}),
			(i.action?.kind === "move" || i.action?.kind === "delete") && /* @__PURE__ */ (0, S.jsx)(sr, {
				state: e,
				task: t,
				model: i
			})
		]
	});
}
// src/ui/panel-content.tsx
function lr({ state: e }) {
	let t = N(e.prefs.language), n = _n(e), r = {
		"review-queue-empty": {
			title: "No tasks pending review",
			detail: ""
		},
		"workspace-unverified": {
			title: "Workspace unavailable",
			detail: "Orca cannot verify the current workspace. Choose a workspace or clear the scope."
		},
		"scope-empty": {
			title: "No tasks in this workspace",
			detail: "Choose another workspace or show all tasks."
		},
		"date-empty": {
			title: "No scheduled work",
			detail: "No tasks on this date match the current filters."
		},
		"undated-empty": {
			title: "No unscheduled work",
			detail: "No undated tasks match the current filters."
		},
		"list-empty": {
			title: "Start your task ledger",
			detail: "Capture a task here, then choose where and when to work on it."
		},
		"open-empty": {
			title: "Your queue is clear",
			detail: "Completed work remains available in Done."
		},
		"done-empty": {
			title: "Completed work will appear here",
			detail: "Finish a task from Open to record the result."
		},
		"archive-empty": {
			title: "No records in the archive",
			detail: "Archived tasks stay here until you restore or delete them."
		},
		filtered: {
			title: "Nothing in this selection",
			detail: "Change the filters or search to see more tasks."
		}
	}[n];
	return /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "empty",
		"data-empty-reason": n,
		children: [
			/* @__PURE__ */ (0, S.jsx)("h3", {
				className: "empty-title",
				children: t(r.title)
			}),
			r.detail && /* @__PURE__ */ (0, S.jsx)("p", {
				className: "empty-detail",
				children: t(r.detail)
			}),
			n === "list-empty" && /* @__PURE__ */ (0, S.jsx)(T, {
				className: "button",
				act: "add-toggle",
				children: t("Add task")
			})
		]
	});
}
function ur({ state: e, now: t }) {
	let n = N(e.prefs.language), r = gn(e, t), i = (n) => {
		let r = /* @__PURE__ */ new Map();
		return /* @__PURE__ */ (0, S.jsx)("ul", {
			className: "rows",
			children: n.map((n) => {
				let i = r.get(n.id) ?? 0;
				return r.set(n.id, i + 1), /* @__PURE__ */ (0, S.jsx)(cr, {
					state: e,
					task: n,
					now: t
				}, `${n.id}:${i}`);
			})
		});
	};
	return r.length ? e.prefs.sort === "manual" || e.screen === "calendar" || e.screen === "review-queue" ? i(r) : /* @__PURE__ */ (0, S.jsx)(S.Fragment, { children: [...on(r)].map(([r, a]) => /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "workspace-group",
		children: [/* @__PURE__ */ (0, S.jsxs)("div", {
			className: "group-heading",
			children: [/* @__PURE__ */ (0, S.jsx)("h3", { children: rn(e.projects, a[0].binding, e.prefs.language) }), ["overdue", "today"].map((e) => {
				let i = a.filter((n) => !n.done && n.archivedAt === void 0 && Be(n, t) === e).length;
				return /* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button",
					act: "group-due",
					scope: r,
					value: e,
					disabled: !i,
					children: n(e === "today" ? "{count} due today" : "{count} overdue", { count: i })
				}, e);
			})]
		}), i(a)]
	}, r)) }) : /* @__PURE__ */ (0, S.jsx)(lr, { state: e });
}
function dr({ state: e, now: t }) {
	return e.screen === "review" ? /* @__PURE__ */ (0, S.jsx)(pr, { state: e }) : e.screen === "calendar" ? /* @__PURE__ */ (0, S.jsx)(mr, {
		state: e,
		now: t
	}) : /* @__PURE__ */ (0, S.jsx)(ur, {
		state: e,
		now: t
	});
}
function fr({ state: e }) {
	if (It(e)) return null;
	let t = N(e.prefs.language), n = [];
	return e.todoLoad.status === "error" && n.push({
		label: t("Task ledger"),
		message: e.todoLoad.message
	}), e.prefsLoad.status === "error" && n.push({
		label: t("Preferences"),
		message: e.prefsLoad.message
	}), n.length ? /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "empty load-state",
		role: "alert",
		children: [
			/* @__PURE__ */ (0, S.jsx)("h3", {
				className: "empty-title",
				children: n.length === 2 ? t("Could not load task data") : t(n[0].label === t("Task ledger") ? "Could not load task ledger" : "Could not load preferences")
			}),
			n.map((e) => /* @__PURE__ */ (0, S.jsxs)("p", {
				className: "empty-detail",
				children: [/* @__PURE__ */ (0, S.jsxs)("strong", { children: [e.label, ": "] }), e.message]
			}, e.label)),
			/* @__PURE__ */ (0, S.jsx)(T, {
				className: "button",
				act: "retry-load",
				children: t("Retry")
			})
		]
	}) : /* @__PURE__ */ (0, S.jsx)("section", {
		className: "empty load-state",
		role: "status",
		children: /* @__PURE__ */ (0, S.jsx)("h3", {
			className: "empty-title",
			children: t("Loading your task ledger…")
		})
	});
}
function pr({ state: e }) {
	let t = N(e.prefs.language), n = ee();
	return /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "review-panel",
		"aria-label": t("Review"),
		children: [/* @__PURE__ */ (0, S.jsxs)("div", {
			className: "review-toolbar",
			children: [
				/* @__PURE__ */ (0, S.jsx)(Tn, {
					state: e,
					field: "review-mode",
					label: t("Review period"),
					value: e.review.mode,
					options: [{
						value: "day",
						label: t("Daily review")
					}, {
						value: "week",
						label: t("Weekly review")
					}]
				}),
				/* @__PURE__ */ (0, S.jsxs)("label", {
					className: "form-field",
					children: [/* @__PURE__ */ (0, S.jsx)("span", {
						className: "field-label",
						children: t("Reference date")
					}), /* @__PURE__ */ (0, S.jsx)("input", {
						className: "field",
						type: "date",
						"data-input": "review-day",
						"aria-label": t("Reference date"),
						value: e.review.day,
						onChange: (e) => n?.input(e.currentTarget)
					})]
				}),
				/* @__PURE__ */ (0, S.jsx)(E, {
					className: "review-scope",
					html: Wn(e, Vn(e))
				})
			]
		}), /* @__PURE__ */ (0, S.jsx)(E, {
			className: "review-body",
			html: Un(e)
		})]
	});
}
function mr({ state: e, now: t }) {
	let n = En(e, t);
	return /* @__PURE__ */ (0, S.jsx)("section", {
		className: "calendar-screen calendar-drawer",
		children: /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "calendar-layout",
			children: [/* @__PURE__ */ (0, S.jsx)(E, { html: n.panel }), /* @__PURE__ */ (0, S.jsxs)("section", {
				className: "calendar-agenda",
				"aria-label": N(e.prefs.language)("Date tasks"),
				children: [/* @__PURE__ */ (0, S.jsx)(E, { html: n.agendaHeader }), /* @__PURE__ */ (0, S.jsx)(ur, {
					state: e,
					now: t
				})]
			})]
		})
	});
}
function hr({ expiresAt: e, language: t }) {
	let [n, r] = (0, x.useState)(Date.now);
	(0, x.useEffect)(() => {
		let e = setInterval(() => r(Date.now()), 250);
		return () => clearInterval(e);
	}, [e]);
	let i = Math.max(0, Math.ceil((e - n) / 1e3));
	return /* @__PURE__ */ (0, S.jsxs)("small", {
		className: "toast-duration",
		"aria-live": "off",
		title: N(t)("Undo window: {seconds}s", { seconds: i }),
		children: [i, "s"]
	});
}
function gr({ state: e }) {
	let t = N(e.prefs.language), n = e.undoReceipts, r = e.toast, i = r && (!r.undoToken || r.tone === "danger" && !n.some((e) => e.token === r.undoToken)), a = n.map((e) => t(e.text, e.values));
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [i && /* @__PURE__ */ (0, S.jsxs)("div", {
		className: `toast ${r.tone}`,
		role: "status",
		children: [/* @__PURE__ */ (0, S.jsx)("span", {
			className: "grow",
			children: t(r.text, r.values)
		}), /* @__PURE__ */ (0, S.jsx)(_e, {
			act: "toast-close",
			name: "close",
			label: t("Dismiss")
		})]
	}), n.map((n, r) => {
		let i = a[r], o = a.some((e, t) => t !== r && e === i) ? t("{action} (operation {position})", {
			action: i,
			position: r + 1
		}) : i;
		return /* @__PURE__ */ (0, S.jsxs)("div", {
			className: `toast ${n.tone}`,
			role: "status",
			children: [
				/* @__PURE__ */ (0, S.jsx)("span", {
					className: "grow",
					children: i
				}),
				/* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button toast-undo",
					act: "undo",
					value: n.token,
					"aria-label": t("Undo: {action}", { action: o }),
					disabled: e.undoPending.includes(n.token),
					children: t("Undo")
				}),
				/* @__PURE__ */ (0, S.jsx)(hr, {
					expiresAt: n.expiresAt,
					language: e.prefs.language
				}),
				/* @__PURE__ */ (0, S.jsx)(T, {
					className: "icon-button",
					act: "toast-close",
					value: n.token,
					title: t("Dismiss"),
					"aria-label": `${t("Dismiss")}: ${o}`,
					children: /* @__PURE__ */ (0, S.jsx)(M, { name: "close" })
				})
			]
		}, n.token);
	})] });
}
// src/ui/panel-header.tsx
function _r({ title: e, label: t }) {
	let n = ee(), r = (0, x.useRef)(null);
	return (0, x.useLayoutEffect)(() => {
		r.current?.focus(), r.current?.select();
	}, []), /* @__PURE__ */ (0, S.jsx)("input", {
		ref: r,
		className: "title-input",
		"data-input": "title",
		maxLength: 40,
		"aria-label": t,
		defaultValue: e,
		autoComplete: "off",
		spellCheck: !1,
		onInput: (e) => n?.input(e.currentTarget),
		onBlur: () => n?.rename(!0)
	});
}
function vr({ state: e, now: t }) {
	let n = N(e.prefs.language), r = It(e), i = Lt(e.screen), a = e.todoLoad.status === "error" || e.prefsLoad.status === "error", o = r ? ln(cn(e), t) : {
		open: 0,
		done: 0,
		archived: 0,
		urgent: 0,
		overdue: 0,
		dueSoon: 0
	}, s = Dt(e.prefs).title, c = [/* @__PURE__ */ (0, S.jsx)("span", { children: r ? n("{count} open", { count: o.open }) : n(a ? "Task counts unavailable" : "Loading…") }, "open")];
	for (let [e, t, r] of [
		[
			o.urgent,
			"{count} urgent",
			""
		],
		[
			o.overdue,
			"{count} overdue",
			"overdue"
		],
		[
			o.dueSoon,
			"{count} due soon",
			""
		]
	]) e && c.push(/* @__PURE__ */ (0, S.jsx)("span", {
		className: r || void 0,
		children: n(t, { count: e })
	}, t));
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsxs)("nav", {
		className: "screen-nav",
		"aria-label": n("Views"),
		children: [
			[
				["tasks", "Tasks"],
				["review-queue", "Pending review"],
				["review", "Review"]
			].map(([t, r]) => /* @__PURE__ */ (0, S.jsx)(T, {
				className: "text-button",
				act: "screen",
				value: t,
				"aria-pressed": t === "tasks" ? i : e.screen === t,
				children: n(r)
			}, t)),
			/* @__PURE__ */ (0, S.jsxs)(T, {
				className: "text-button screen-calendar",
				act: "calendar-toggle",
				"aria-pressed": e.calendarOpen || e.screen === "calendar",
				children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "calendar" }), n("Calendar")]
			}),
			/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "anchor nav-anchor",
				children: [/* @__PURE__ */ (0, S.jsx)(_e, {
					act: "settings-toggle",
					popup: "menu",
					name: "gear",
					label: n("Settings"),
					"aria-haspopup": "menu",
					"aria-expanded": e.popover === "settings"
				}), e.popover === "settings" && /* @__PURE__ */ (0, S.jsx)(Cn, { state: e })]
			})
		]
	}), /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "list-toolbar",
		children: [/* @__PURE__ */ (0, S.jsxs)("section", {
			className: "list-workspace",
			"aria-label": n("Tasks"),
			children: [
				/* @__PURE__ */ (0, S.jsxs)("header", {
					className: "list-identity",
					children: [/* @__PURE__ */ (0, S.jsxs)("div", {
						className: "anchor",
						children: [/* @__PURE__ */ (0, S.jsxs)(T, {
							className: "list-picker",
							act: "lists-toggle",
							popup: "menu",
							"aria-expanded": e.popover === "lists",
							"aria-haspopup": "menu",
							title: n("Lists"),
							children: [/* @__PURE__ */ (0, S.jsx)("strong", { children: s }), /* @__PURE__ */ (0, S.jsx)(M, { name: "list" })]
						}), e.popover === "lists" && /* @__PURE__ */ (0, S.jsx)(wn, { state: e })]
					}), /* @__PURE__ */ (0, S.jsxs)(T, {
						className: "text-button",
						act: "title-edit",
						"aria-label": n("Rename the list, now \"{title}\"", { title: s }),
						children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "edit" }), n("Rename")]
					})]
				}),
				e.renaming && /* @__PURE__ */ (0, S.jsxs)("label", {
					className: "rename-session",
					children: [n("List name"), /* @__PURE__ */ (0, S.jsx)(_r, {
						title: s,
						label: n("List name")
					})]
				}),
				/* @__PURE__ */ (0, S.jsx)("div", {
					className: "ledger-metrics",
					role: "group",
					"aria-label": n("Task counts"),
					children: c
				}),
				/* @__PURE__ */ (0, S.jsxs)("div", {
					className: "task-entry-toolbar",
					children: [
						/* @__PURE__ */ (0, S.jsxs)(T, {
							className: "button primary add-task",
							act: "add-toggle",
							"aria-label": n(e.adding ? "Close" : "New to-do"),
							children: [/* @__PURE__ */ (0, S.jsx)(M, { name: e.adding ? "close" : "plus" }), /* @__PURE__ */ (0, S.jsx)("span", { children: n(e.adding ? "Close" : "Add task") })]
						}),
						/* @__PURE__ */ (0, S.jsx)("span", { className: "grow" }),
						i && /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsx)(_e, {
							act: "search-toggle",
							name: "search",
							label: n(e.searching ? "Close search" : "Search"),
							"aria-expanded": e.searching
						}), /* @__PURE__ */ (0, S.jsxs)("div", {
							className: "anchor",
							children: [/* @__PURE__ */ (0, S.jsx)(_e, {
								act: "filter-toggle",
								popup: "menu",
								name: "filter",
								label: n(dn(e).filtered ? "Filter (active)" : "Filter"),
								"aria-expanded": e.popover === "filter",
								"aria-haspopup": "dialog",
								"data-on": dn(e).filtered ? "true" : void 0
							}), e.popover === "filter" && /* @__PURE__ */ (0, S.jsx)(Sn, { state: e })]
						})] })
					]
				})
			]
		}), /* @__PURE__ */ (0, S.jsxs)("nav", {
			className: "utility-bar",
			"aria-label": n("Lists, export and import"),
			children: [
				/* @__PURE__ */ (0, S.jsxs)("div", {
					className: "anchor",
					children: [/* @__PURE__ */ (0, S.jsxs)(T, {
						className: "text-button",
						act: "lists-manage",
						popup: "menu",
						"aria-haspopup": "menu",
						"aria-expanded": e.popover === "lists-manage",
						children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "list" }), n("Lists")]
					}), e.popover === "lists-manage" && /* @__PURE__ */ (0, S.jsx)(wn, { state: e })]
				}),
				/* @__PURE__ */ (0, S.jsxs)(T, {
					className: "text-button",
					act: "import",
					disabled: !!e.transfer,
					children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "upload" }), n("Import")]
				}),
				/* @__PURE__ */ (0, S.jsxs)(T, {
					className: "text-button",
					act: "export-json",
					disabled: !!e.transfer || !!e.preparedBackup,
					children: [/* @__PURE__ */ (0, S.jsx)(M, { name: "download" }), n("Backup")]
				}),
				/* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button",
					act: "export-markdown",
					title: n("Export as Markdown"),
					children: n("Markdown")
				}),
				/* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button",
					act: "copy-inbox",
					title: n("Copy instructions for agents"),
					children: n("Agent inbox")
				})
			]
		})]
	})] });
}
// src/core/reminders.ts
var yr = "reminded", br = [
	"5",
	"30",
	"tomorrow"
], xr = [
	"paused",
	"quiet",
	"snoozed",
	"delivered",
	"undelivered",
	"unknown",
	"dismissed"
];
function Sr(e) {
	return br.some((t) => e === t);
}
function Cr(e) {
	let { id: t, deadlineAt: n, remindBeforeMinutes: r, due: i } = e;
	if (n !== void 0 && r !== void 0) return {
		id: t,
		version: `${n}:${r}`,
		at: Fe(n, r)
	};
	if (i) return {
		id: t,
		version: i,
		at: Date.parse(`${i}T00:00`)
	};
}
function wr(e) {
	return !e || typeof e != "object" ? [] : Array.isArray(e) ? e.flatMap((e) => {
		if (!e || typeof e != "object") return [];
		let { id: t, version: n, at: r, state: i } = e;
		return typeof t == "string" && typeof n == "string" && P(r) && xr.some((e) => e === i) ? [{
			id: t,
			version: n,
			at: r,
			state: i
		}] : [];
	}) : Object.entries(e).flatMap(([e, t]) => Te(t) ? [{
		id: e,
		version: t,
		at: Date.parse(`${t}T00:00`),
		state: "unknown"
	}] : []);
}
function Tr(e, t) {
	let n = new Map(e.map((e) => [e.id, e]));
	return t.flatMap((e) => {
		let t = n.get(e.id);
		return t && !t.done && t.archivedAt === void 0 && e.state !== "dismissed" && e.state !== "paused" && Cr(t)?.version === e.version ? [{
			entry: e,
			todo: t
		}] : [];
	});
}
// src/ui/attention.ts
function Er(e) {
	let t = N(e.prefs.language), n = e.todos.filter((t) => t.binding ? !Zt(e.projects, t.binding) || t.binding.kind === "workspace" && !Qt(e.projects, t.binding)?.uniqueId : t.removedTarget?.status === "pending");
	if (!n.length && !e.confirmRemoved) return "";
	let r = n.filter((e) => !e.binding), i = (n) => `${e.prefs.lists.find((e) => e.id === Ye(n))?.title ?? Ye(n)} · ${n.archivedAt === void 0 ? n.done ? t("Done") : t("Open") : t("Archived")}`, a = e.confirmRemoved ? `<div class="target-confirm" role="group" aria-label="${t("Confirm removed target cleanup")}"><p>${t("Delete these {count} to-dos? Undo will be available.", { count: e.confirmRemoved.length })}</p><ul>${e.confirmRemoved.map((e) => `<li><strong>${D(Ht(e))}</strong><div>${D(i(e))}</div><div>${D(e.removedTarget.binding.hostId)} · ${D(e.removedTarget.path)}</div></li>`).join("")}</ul><div class="form-actions"><button class="button ghost" type="button" data-act="targets-delete-no">${t("Cancel")}</button><button class="button danger" type="button" data-act="targets-delete-yes">${t("Delete confirmed to-dos")}</button></div></div>` : "", o = e.targetsOpen ? n.map((e) => {
		let n = e.binding ? void 0 : e.removedTarget, r = e.binding ?? n.binding, a = `${r.projectName}${r.kind === "workspace" ? ` › ${r.workspaceName}` : ""} · ${r.hostId}`, o = (n, r) => `<button class="text-button${n === "delete" ? " danger" : ""}" type="button" data-act="target-${n}" data-id="${D(e.id)}">${t(r)}</button>`;
		return `<li><strong>${D(Ht(e))}</strong><div>${D(i(e))}</div><div>${D(a)}</div>${n ? `<div>${D(n.path)}</div>` : ""}<p class="target-explanation">${t(n ? "Workspace removal confirmed. Text kept; binding detached." : "Target needs verification. It may be hidden, offline or absent from this listing. Binding kept.")}</p><div class="reminder-actions">${o("edit", "Review binding")}${n ? o("keep", "Keep unbound") + o("delete", "Delete…") : ""}</div></li>`;
	}).join("") : "";
	return `<section class="reminder-center target-center" aria-label="${t("Targets needing attention")}"><button class="text-button" type="button" data-act="targets-toggle" aria-expanded="${e.targetsOpen}">${t("Targets need attention")} (${n.length})</button>${a || (e.targetsOpen ? `<div class="target-tools"><button class="text-button" type="button" data-act="refresh-directory">${t("Refresh targets")}</button>${r.length ? `<button class="text-button danger" type="button" data-act="targets-delete-ask">${t("Delete confirmed removals…")}</button>` : ""}</div><ul>${o}</ul>` : "")}</section>`;
}
// src/core/rescue-backup.ts
function Dr(e) {
	let t = /* @__PURE__ */ new Map();
	for (let { id: n } of e) t.set(n, (t.get(n) ?? 0) + 1);
	return [...t].flatMap(([e, t]) => t > 1 ? [{
		id: e,
		count: t
	}] : []);
}
// src/ui/panel-summary.tsx
function Or({ state: e }) {
	let t = N(e.prefs.language), n = xe(e.prefs.language, typeof navigator > "u" ? "en" : navigator.language), r = new Map(e.activityOpen ? Dr(e.todos).map(({ id: e }) => [e, 0]) : []);
	for (let t of e.launches) {
		let e = r.get(t.todoId);
		e !== void 0 && r.set(t.todoId, e + 1);
	}
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [e.transfer ? /* @__PURE__ */ (0, S.jsxs)("div", {
		role: "status",
		children: [
			t(e.transfer.kind === "backup" ? "Preparing backup" : "Importing"),
			"… ",
			e.transfer.total ? Math.floor(100 * e.transfer.processed / e.transfer.total) : 0,
			"%"
		]
	}) : e.rescueBackup === "available" ? /* @__PURE__ */ (0, S.jsxs)("div", {
		role: "status",
		children: [
			t("Duplicate legacy IDs prevented a full backup."),
			/* @__PURE__ */ (0, S.jsx)("p", { children: t("The rescue file contains full prompts and paths. Restore requires an empty ledger and has no in-app undo.") }),
			/* @__PURE__ */ (0, S.jsx)(T, {
				className: "text-button",
				act: "backup-rescue",
				children: t("Save rescue backup")
			}),
			/* @__PURE__ */ (0, S.jsx)(T, {
				className: "text-button",
				act: "backup-cancel",
				children: t("Cancel")
			})
		]
	}) : e.preparedBackup && /* @__PURE__ */ (0, S.jsxs)("div", {
		role: "status",
		children: [
			t(e.rescueBackup === "prepared" ? "Rescue backup ready. Keep this file for recovery." : "Backup snapshot ready: to-dos, lists, activity and launch history."),
			/* @__PURE__ */ (0, S.jsx)(T, {
				className: "text-button",
				act: "backup-save",
				children: t(e.rescueBackup === "prepared" ? "Save prepared rescue file" : "Save prepared backup")
			}),
			/* @__PURE__ */ (0, S.jsx)(T, {
				className: "text-button",
				act: "backup-cancel",
				children: t("Cancel")
			})
		]
	}), /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "activity-center",
		"aria-label": t("Activity history"),
		children: [/* @__PURE__ */ (0, S.jsx)(T, {
			className: "text-button",
			act: "activity-toggle",
			"aria-controls": "activity-popover",
			"aria-haspopup": "dialog",
			"aria-expanded": e.activityOpen,
			children: t("Activity history")
		}), e.activityOpen && /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "center-popover",
			id: "activity-popover",
			popover: "manual",
			role: "dialog",
			"aria-label": t("Activity history"),
			children: [
				/* @__PURE__ */ (0, S.jsxs)("div", {
					className: "center-heading",
					children: [
						/* @__PURE__ */ (0, S.jsx)("strong", { children: t("Activity history") }),
						/* @__PURE__ */ (0, S.jsx)("span", { className: "grow" }),
						/* @__PURE__ */ (0, S.jsx)(_e, {
							act: "activity-refresh",
							name: "refresh",
							label: t("Refresh"),
							disabled: e.activityBusy
						}),
						/* @__PURE__ */ (0, S.jsx)(_e, {
							act: "activity-toggle",
							name: "close",
							label: t("Close")
						})
					]
				}),
				r.size > 0 && /* @__PURE__ */ (0, S.jsx)("ul", {
					"aria-label": t("Duplicate legacy IDs"),
					children: [...r].map(([e, n]) => /* @__PURE__ */ (0, S.jsx)("li", { children: t("Legacy ID {id} · {count} launch records", {
						id: e,
						count: n
					}) }, e))
				}),
				/* @__PURE__ */ (0, S.jsx)("ul", { children: e.activity.items.length ? e.activity.items.map((i) => /* @__PURE__ */ (0, S.jsxs)("li", { children: [
					/* @__PURE__ */ (0, S.jsx)("strong", { children: i.title }),
					/* @__PURE__ */ (0, S.jsxs)("div", { children: [
						t(i.kind.replaceAll("_", " ")),
						" · ",
						t(i.actor),
						" · ",
						new Date(i.at).toLocaleString(n)
					] }),
					r.has(i.todoId) && /* @__PURE__ */ (0, S.jsx)("div", { children: t("Legacy ID group {id}", { id: i.todoId }) }),
					/* @__PURE__ */ (0, S.jsxs)("div", { children: [e.prefs.lists.find((e) => e.id === i.list)?.title ?? i.list, i.binding && ` · ${i.binding.projectName} · ${i.binding.hostId}`] }),
					i.detail && /* @__PURE__ */ (0, S.jsx)("div", { children: i.detail })
				] }, i.id)) : /* @__PURE__ */ (0, S.jsx)("li", { children: t("No activity recorded yet.") }) }),
				e.activity.next && /* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button",
					act: "activity-more",
					disabled: e.activityBusy,
					children: t("Older activity")
				}),
				e.activityBusy && /* @__PURE__ */ (0, S.jsx)("div", {
					role: "status",
					children: t("Loading activity…")
				})
			]
		})]
	})] });
}
function kr({ state: e }) {
	let t = N(e.prefs.language), n = It(e), r = Tr(e.todos, e.reminders), i = (e) => e.state === "snoozed" ? t("Snoozed until {time}", { time: `${Oe(e.at).replace("T", " ")} · ${F(e.at)}` }) : e.state === "quiet" ? t("Desktop notification skipped during quiet hours") : e.state === "undelivered" ? t("Desktop notification not delivered") : e.state === "unknown" ? t("Desktop delivery not confirmed") : t("Desktop notification delivered");
	return /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "reminder-center",
		"aria-label": t("Reminders"),
		children: [/* @__PURE__ */ (0, S.jsxs)(T, {
			className: "text-button",
			act: "reminders-toggle",
			"aria-controls": "reminders-popover",
			"aria-haspopup": "dialog",
			"aria-expanded": e.remindersOpen,
			disabled: !n,
			children: [t("Reminders"), n && ` (${r.length})`]
		}), n && e.remindersOpen && /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "center-popover",
			id: "reminders-popover",
			popover: "manual",
			role: "dialog",
			"aria-label": t("Reminders"),
			children: [/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "center-heading",
				children: [
					/* @__PURE__ */ (0, S.jsx)("strong", { children: t("Reminders") }),
					/* @__PURE__ */ (0, S.jsx)("span", { className: "grow" }),
					/* @__PURE__ */ (0, S.jsx)(_e, {
						act: "reminders-toggle",
						name: "close",
						label: t("Close")
					})
				]
			}), /* @__PURE__ */ (0, S.jsx)("ul", { children: r.length ? r.map(({ entry: e, todo: n }) => {
				let r = {
					task: e.id,
					"data-version": e.version,
					"data-at": e.at
				};
				return /* @__PURE__ */ (0, S.jsxs)("li", { children: [
					/* @__PURE__ */ (0, S.jsx)("strong", { children: Ht(n) }),
					/* @__PURE__ */ (0, S.jsx)("div", { children: i(e) }),
					/* @__PURE__ */ (0, S.jsxs)("div", {
						className: "reminder-actions",
						children: [
							/* @__PURE__ */ (0, S.jsx)(T, {
								className: "text-button",
								act: "reminder-view",
								...r,
								children: t("View to-do")
							}),
							e.state !== "snoozed" && br.map((e) => /* @__PURE__ */ (0, S.jsx)(T, {
								className: "text-button",
								act: "reminder-snooze",
								...r,
								value: String(e),
								title: e === "tomorrow" ? t("At the same local time") : void 0,
								children: e === "tomorrow" ? t("Snooze until tomorrow") : t("Snooze {count} min", { count: e })
							}, e)),
							/* @__PURE__ */ (0, S.jsx)(T, {
								className: "text-button",
								act: "reminder-dismiss",
								...r,
								children: t("Dismiss")
							})
						]
					})
				] }, `${e.id}:${e.version}`);
			}) : /* @__PURE__ */ (0, S.jsx)("li", { children: t("No reminders to handle.") }) })]
		})]
	});
}
function Ar({ state: e, tasks: t }) {
	let n = N(e.prefs.language);
	return e.prefs.view === "archived" || !t.length ? null : /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "completed-operations",
		"aria-label": n("Done"),
		children: [
			/* @__PURE__ */ (0, S.jsxs)("details", {
				className: "bulk-preview",
				children: [/* @__PURE__ */ (0, S.jsxs)("summary", { children: [
					n("Done"),
					" · ",
					t.length
				] }), /* @__PURE__ */ (0, S.jsx)("ol", { children: t.map((e, t) => /* @__PURE__ */ (0, S.jsx)("li", { children: Ht(e) }, e.id + ":" + t)) })]
			}),
			/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "bulk-tools",
				children: [/* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button",
					act: "archive-done",
					disabled: e.confirmClear,
					title: n("Put the done to-dos listed here away"),
					children: n("Archive done")
				}), /* @__PURE__ */ (0, S.jsx)(T, {
					className: "text-button",
					act: "clear-ask",
					disabled: e.confirmClear,
					children: n("Clear done")
				})]
			}),
			e.confirmClear && /* @__PURE__ */ (0, S.jsxs)("div", {
				className: "bulk-decision",
				role: "group",
				"aria-label": n("Delete {count} done?", { count: t.length }),
				children: [
					/* @__PURE__ */ (0, S.jsx)("p", { children: n("Delete {count} done?", { count: t.length }) }),
					/* @__PURE__ */ (0, S.jsx)(T, {
						className: "button danger",
						act: "clear-yes",
						children: n("Delete")
					}),
					/* @__PURE__ */ (0, S.jsx)(T, {
						className: "button ghost",
						act: "clear-no",
						children: n("Keep")
					})
				]
			})
		]
	});
}
function jr({ state: e, now: t }) {
	let n = N(e.prefs.language), r = It(e), i = Lt(e.screen), a = i ? gn(e, t) : [], o = i ? cn(e) : [], s = ln(o, t), c = o.filter((e) => !e.done && e.archivedAt === void 0 && Ie(e, t)), l = [
		{
			value: "open",
			label: "Open",
			count: s.open
		},
		{
			value: "done",
			label: "Done",
			count: s.done
		},
		{
			value: "all",
			label: "All",
			count: s.open + s.done
		},
		{
			value: "archived",
			label: "Archived",
			count: s.archived
		}
	], u = !r || e.screen === "review" ? "" : Er(e);
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsxs)("div", {
		className: "ledger-centers",
		children: [
			/* @__PURE__ */ (0, S.jsx)(Or, { state: e }),
			u && /* @__PURE__ */ (0, S.jsx)(E, { html: u }),
			e.screen !== "review" && /* @__PURE__ */ (0, S.jsx)(kr, { state: e })
		]
	}), i && /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [r && c.length > 0 && /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "due-soon-notice",
		role: "status",
		children: [
			xe(e.prefs.language, typeof document > "u" ? "en" : navigator.language) === "en" ? c.length + (c.length === 1 ? " to-do due soon" : " to-dos due soon") : n("{count} to-do(s) due soon", { count: c.length }),
			" · ",
			Ht(c[0])
		]
	}), /* @__PURE__ */ (0, S.jsxs)("section", {
		className: "task-filters",
		children: [
			/* @__PURE__ */ (0, S.jsx)(E, { html: Wn(e) }),
			/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "projection-controls",
				children: [/* @__PURE__ */ (0, S.jsx)("div", {
					className: "status-tabs",
					role: "group",
					"aria-label": n("Task status"),
					children: l.map((t) => /* @__PURE__ */ (0, S.jsxs)(T, {
						className: "text-button status-tab",
						act: "tab",
						value: t.value,
						"aria-pressed": t.value === e.prefs.view,
						children: [n(t.label), r && /* @__PURE__ */ (0, S.jsx)("span", {
							className: "count",
							children: t.value === e.prefs.view ? a.length : t.count
						})]
					}, t.value))
				}), /* @__PURE__ */ (0, S.jsxs)("div", {
					className: "order-picker anchor picker-anchor",
					children: [
						/* @__PURE__ */ (0, S.jsx)("span", {
							className: "field-label",
							children: n("Sort")
						}),
						/* @__PURE__ */ (0, S.jsxs)(T, {
							className: "field picker-trigger",
							act: "pick-sort-toggle",
							popup: "menu",
							"aria-label": `${n("Sort")}: ${n(yt[e.prefs.sort])}`,
							"aria-haspopup": "menu",
							"aria-expanded": e.popover === "pick-sort",
							children: [/* @__PURE__ */ (0, S.jsx)("span", {
								className: "grow scope-value",
								children: n(yt[e.prefs.sort])
							}), /* @__PURE__ */ (0, S.jsx)(M, { name: "chevron" })]
						}),
						e.popover === "pick-sort" && /* @__PURE__ */ (0, S.jsx)(ve, {
							className: "picker-popover",
							label: n("Sort"),
							children: _t.map((t) => /* @__PURE__ */ (0, S.jsx)(xn, {
								act: "sort",
								value: t,
								text: n(yt[t]),
								checked: t === e.prefs.sort,
								tabIndex: -1,
								radio: !0
							}, t))
						})
					]
				})]
			}),
			r && /* @__PURE__ */ (0, S.jsx)(Ar, {
				state: e,
				tasks: a.filter((e) => e.done)
			})
		]
	})] })] });
}
// node_modules/@radix-ui/primitive/dist/index.mjs
var Mr = Object.defineProperty, Nr = (e, t) => Mr(e, "name", {
	value: t,
	configurable: !0
}), Pr = !!(typeof window < "u" && window.document && window.document.createElement);
function Fr(e, t, { checkForDefaultPrevented: n = !0 } = {}) {
	return /* @__PURE__ */ Nr(function(r) {
		if (e?.(r), n === !1 || !r || !r.defaultPrevented) return t?.(r);
	}, "handleEvent");
}
Nr(Fr, "composeEventHandlers");
function Ir(e) {
	if (!Pr) throw Error("Cannot access window outside of the DOM");
	return e?.ownerDocument?.defaultView ?? window;
}
Nr(Ir, "getOwnerWindow");
function Lr(e) {
	if (!Pr) throw Error("Cannot access document outside of the DOM");
	return e?.ownerDocument ?? document;
}
Nr(Lr, "getOwnerDocument");
function Rr(e, t = !1) {
	let { activeElement: n } = Lr(e);
	if (!n?.nodeName) return null;
	if (zr(n) && n.contentDocument) return Rr(n.contentDocument.body, t);
	if (t) {
		let e = n.getAttribute("aria-activedescendant");
		if (e) {
			let t = Lr(n).getElementById(e);
			if (t) return t;
		}
	}
	return n;
}
Nr(Rr, "getActiveElement");
function zr(e) {
	return e.tagName === "IFRAME";
}
Nr(zr, "isFrame");
// node_modules/@radix-ui/react-compose-refs/dist/index.mjs
var Br = Object.defineProperty, Vr = (e, t) => Br(e, "name", {
	value: t,
	configurable: !0
});
function Hr(e, t) {
	if (typeof e == "function") return e(t);
	e != null && (e.current = t);
}
Vr(Hr, "setRef");
function Ur(...e) {
	return (t) => {
		let n = !1, r = e.map((e) => {
			let r = Hr(e, t);
			return !n && typeof r == "function" && (n = !0), r;
		});
		if (n) return () => {
			for (let t = 0; t < r.length; t++) {
				let n = r[t];
				typeof n == "function" ? n() : Hr(e[t], null);
			}
		};
	};
}
Vr(Ur, "composeRefs");
function Wr(...e) {
	return x.useCallback(Ur(...e), e);
}
Vr(Wr, "useComposedRefs");
// node_modules/@radix-ui/react-context/dist/index.mjs
var Gr = Object.defineProperty, Kr = (e, t) => Gr(e, "name", {
	value: t,
	configurable: !0
});
// @__NO_SIDE_EFFECTS__
function qr(e, t) {
	let n = x.createContext(t);
	n.displayName = e + "Context";
	let r = /* @__PURE__ */ Kr((e) => {
		let { children: t, ...r } = e, i = x.useMemo(() => r, Object.values(r));
		return /* @__PURE__ */ (0, S.jsx)(n.Provider, {
			value: i,
			children: t
		});
	}, "Provider");
	r.displayName = e + "Provider";
	function i(r, i = {}) {
		let { optional: a = !1 } = i, o = x.useContext(n);
		if (o) return o;
		if (t !== void 0) return t;
		if (!a) throw Error(`\`${r}\` must be used within \`${e}\``);
	}
	return Kr(i, "useContext"), [r, i];
}
Kr(qr, "createContext");
// @__NO_SIDE_EFFECTS__
function Jr(e, t = []) {
	let n = [];
	function r(t, r) {
		let i = x.createContext(r);
		i.displayName = t + "Context";
		let a = n.length;
		n = [...n, r];
		let o = /* @__PURE__ */ Kr((t) => {
			let { scope: n, children: r, ...o } = t, s = n?.[e]?.[a] || i, c = x.useMemo(() => o, Object.values(o));
			return /* @__PURE__ */ (0, S.jsx)(s.Provider, {
				value: c,
				children: r
			});
		}, "Provider");
		o.displayName = t + "Provider";
		function s(n, o, s = {}) {
			let { optional: c = !1 } = s, l = o?.[e]?.[a] || i, u = x.useContext(l);
			if (u) return u;
			if (r !== void 0) return r;
			if (!c) throw Error(`\`${n}\` must be used within \`${t}\``);
		}
		return Kr(s, "useContext"), [o, s];
	}
	Kr(r, "createContext");
	let i = /* @__PURE__ */ Kr(() => {
		let t = n.map((e) => x.createContext(e));
		return /* @__PURE__ */ Kr(function(n) {
			let r = n?.[e] || t;
			return x.useMemo(() => ({ [`__scope${e}`]: {
				...n,
				[e]: r
			} }), [n, r]);
		}, "useScope");
	}, "createScope");
	return i.scopeName = e, [r, Yr(i, ...t)];
}
Kr(Jr, "createContextScope");
function Yr(...e) {
	let t = e[0];
	if (e.length === 1) return t;
	let n = /* @__PURE__ */ Kr(() => {
		let n = e.map((e) => ({
			useScope: e(),
			scopeName: e.scopeName
		}));
		return /* @__PURE__ */ Kr(function(e) {
			let r = n.reduce((t, { useScope: n, scopeName: r }) => {
				let i = n(e)[`__scope${r}`];
				return {
					...t,
					...i
				};
			}, {});
			return x.useMemo(() => ({ [`__scope${t.scopeName}`]: r }), [r]);
		}, "useComposedScopes");
	}, "createScope");
	return n.scopeName = t.scopeName, n;
}
Kr(Yr, "composeContextScopes");
// node_modules/@radix-ui/react-use-layout-effect/dist/index.mjs
var Xr = globalThis?.document ? x.useLayoutEffect : () => {}, Zr = Object.defineProperty, Qr = (e, t) => Zr(e, "name", {
	value: t,
	configurable: !0
}), $r = x.useId || (() => void 0), ei = 0;
function ti(e) {
	let [t, n] = x.useState($r());
	return Xr(() => {
		e || n((e) => e ?? String(ei++));
	}, [e]), e || (t ? `radix-${t}` : "");
}
Qr(ti, "useId");
// node_modules/@radix-ui/react-use-effect-event/dist/index.mjs
var ni = Object.defineProperty, ri = (e, t) => ni(e, "name", {
	value: t,
	configurable: !0
}), ii = x.useEffectEvent, ai = x.useInsertionEffect;
function oi(e) {
	if (typeof ii == "function") return ii(e);
	let t = x.useRef(() => {
		throw Error("Cannot call an event handler while rendering.");
	});
	return typeof ai == "function" ? ai(() => {
		t.current = e;
	}) : Xr(() => {
		t.current = e;
	}), x.useMemo(() => ((...e) => t.current?.(...e)), []);
}
ri(oi, "useEffectEvent");
// node_modules/@radix-ui/react-use-controllable-state/dist/index.mjs
var si = Object.defineProperty, ci = (e, t) => si(e, "name", {
	value: t,
	configurable: !0
}), li = x.useInsertionEffect || Xr;
function ui({ prop: e, defaultProp: t, onChange: n = /* @__PURE__ */ ci(() => {}, "onChange"), caller: r }) {
	let [i, a, o] = di({
		defaultProp: t,
		onChange: n
	}), s = e !== void 0;
	return [s ? e : i, x.useCallback((t) => {
		if (s) {
			let n = fi(t) ? t(e) : t;
			n !== e && o.current?.(n);
		} else a(t);
	}, [
		s,
		e,
		a,
		o
	])];
}
ci(ui, "useControllableState");
function di({ defaultProp: e, onChange: t }) {
	let [n, r] = x.useState(e), i = x.useRef(n), a = x.useRef(t);
	return li(() => {
		a.current = t;
	}, [t]), x.useEffect(() => {
		i.current !== n && (a.current?.(n), i.current = n);
	}, [n, i]), [
		n,
		r,
		a
	];
}
ci(di, "useUncontrolledState");
function fi(e) {
	return typeof e == "function";
}
ci(fi, "isFunction");
var pi = Symbol("RADIX:SYNC_STATE");
function mi(e, t, n, r) {
	let { prop: i, defaultProp: a, onChange: o, caller: s } = t, c = i !== void 0, l = oi(o), u = [{
		...n,
		state: a
	}];
	r && u.push(r);
	let [d, f] = x.useReducer((t, n) => {
		if (n.type === pi) return {
			...t,
			state: n.state
		};
		let r = e(t, n);
		return c && !Object.is(r.state, t.state) && l(r.state), r;
	}, ...u), p = d.state, m = x.useRef(p);
	x.useEffect(() => {
		m.current !== p && (m.current = p, c || l(p));
	}, [
		p,
		m,
		c
	]);
	let h = x.useMemo(() => i === void 0 ? d : {
		...d,
		state: i
	}, [d, i]);
	return x.useEffect(() => {
		c && !Object.is(i, d.state) && f({
			type: pi,
			state: i
		});
	}, [
		i,
		d.state,
		c
	]), [h, f];
}
ci(mi, "useControllableStateReducer");
// node_modules/@radix-ui/react-slot/dist/index.mjs
var hi = Object.defineProperty, gi = (e, t) => hi(e, "name", {
	value: t,
	configurable: !0
});
// @__NO_SIDE_EFFECTS__
function _i(e) {
	let t = x.forwardRef((t, n) => {
		let { children: r, ...i } = t, a = null, o = !1, s = [];
		Ti(r) && typeof ki == "function" && (r = ki(r._payload)), x.Children.forEach(r, (e) => {
			if (Ci(e)) {
				o = !0;
				let t = e, n = "child" in t.props ? t.props.child : t.props.children;
				Ti(n) && typeof ki == "function" && (n = ki(n._payload)), a = bi(t, n), s.push(a?.props?.children);
			} else s.push(e);
		}), a ? a = x.cloneElement(a, void 0, s) : !o && x.Children.count(r) === 1 && x.isValidElement(r) && (a = r);
		let c = a ? Si(a) : void 0, l = Wr(n, c);
		if (!a) {
			if (r || r === 0) throw Error(o ? Oi(e) : Di(e));
			return r;
		}
		let u = xi(i, a.props ?? {});
		return a.type !== x.Fragment && (u.ref = n ? l : c), x.cloneElement(a, u);
	});
	return t.displayName = `${e}.Slot`, t;
}
gi(_i, "createSlot");
var vi = Symbol.for("radix.slottable");
// @__NO_SIDE_EFFECTS__
function yi(e) {
	let t = /* @__PURE__ */ gi((e) => "child" in e ? e.children(e.child) : e.children, "Slottable");
	return t.displayName = `${e}.Slottable`, t.__radixId = vi, t;
}
gi(yi, "createSlottable");
var bi = /* @__PURE__ */ gi((e, t) => {
	if ("child" in e.props) {
		let t = e.props.child;
		return x.isValidElement(t) ? x.cloneElement(t, void 0, e.props.children(t.props.children)) : null;
	}
	return x.isValidElement(t) ? t : null;
}, "getSlottableElementFromSlottable");
function xi(e, t) {
	let n = { ...t };
	for (let r in t) {
		let i = e[r], a = t[r];
		/^on[A-Z]/.test(r) ? i && a ? n[r] = (...e) => {
			let t = a(...e);
			return i(...e), t;
		} : i && (n[r] = i) : r === "style" ? n[r] = {
			...i,
			...a
		} : r === "className" && (n[r] = [i, a].filter(Boolean).join(" "));
	}
	return {
		...e,
		...n
	};
}
gi(xi, "mergeProps");
function Si(e) {
	let t = Object.getOwnPropertyDescriptor(e.props, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning;
	return n ? e.ref : (t = Object.getOwnPropertyDescriptor(e, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning, n ? e.props.ref : e.props.ref || e.ref);
}
gi(Si, "getElementRef");
function Ci(e) {
	return x.isValidElement(e) && typeof e.type == "function" && "__radixId" in e.type && e.type.__radixId === vi;
}
gi(Ci, "isSlottable");
var wi = Symbol.for("react.lazy");
function Ti(e) {
	return typeof e == "object" && !!e && "$$typeof" in e && e.$$typeof === wi && "_payload" in e && Ei(e._payload);
}
gi(Ti, "isLazyComponent");
function Ei(e) {
	return typeof e == "object" && !!e && "then" in e;
}
gi(Ei, "isPromiseLike");
var Di = /* @__PURE__ */ gi((e) => `${e} failed to slot onto its children. Expected a single React element child or \`Slottable\`.`, "createSlotError"), Oi = /* @__PURE__ */ gi((e) => `${e} failed to slot onto its \`Slottable\`. Expected \`Slottable\` to receive a single React element child.`, "createSlottableError"), ki = x.use, Ai = Object.defineProperty, ji = (e, t) => Ai(e, "name", {
	value: t,
	configurable: !0
}), Mi = [
	"a",
	"button",
	"div",
	"form",
	"h2",
	"h3",
	"img",
	"input",
	"label",
	"li",
	"nav",
	"ol",
	"p",
	"select",
	"span",
	"svg",
	"ul"
].reduce((e, t) => {
	let n = /* @__PURE__ */ _i(`Primitive.${t}`), r = x.forwardRef((e, r) => {
		let { asChild: i, ...a } = e, o = i ? n : t;
		return typeof window < "u" && (window[Symbol.for("radix-ui")] = !0), /* @__PURE__ */ (0, S.jsx)(o, {
			...a,
			ref: r
		});
	});
	return r.displayName = `Primitive.${t}`, {
		...e,
		[t]: r
	};
}, {});
function Ni(e, t) {
	e && y.flushSync(() => e.dispatchEvent(t));
}
ji(Ni, "dispatchDiscreteCustomEvent");
// node_modules/@radix-ui/react-use-callback-ref/dist/index.mjs
var Pi = Object.defineProperty, Fi = (e, t) => Pi(e, "name", {
	value: t,
	configurable: !0
});
function L(e) {
	let t = x.useRef(e);
	return x.useEffect(() => {
		t.current = e;
	}), x.useMemo(() => ((...e) => t.current?.(...e)), []);
}
Fi(L, "useCallbackRef");
// node_modules/@radix-ui/react-dismissable-layer/dist/index.mjs
var R = Object.defineProperty, z = (e, t) => R(e, "name", {
	value: t,
	configurable: !0
}), Ii = "dismissableLayer.update", Li = "dismissableLayer.pointerDownOutside", Ri = "dismissableLayer.focusOutside", zi, Bi = x.createContext({
	layers: /* @__PURE__ */ new Set(),
	layersWithOutsidePointerEventsDisabled: /* @__PURE__ */ new Set(),
	branches: /* @__PURE__ */ new Set(),
	dismissableSurfaces: /* @__PURE__ */ new Set()
}), Vi = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ z(function(e, t) {
	let { disableOutsidePointerEvents: n = !1, deferPointerDownOutside: r = !1, onEscapeKeyDown: i, onPointerDownOutside: a, onFocusOutside: o, onInteractOutside: s, onDismiss: c, ...l } = e, u = x.useContext(Bi), [d, f] = x.useState(null), p = d?.ownerDocument ?? globalThis?.document, [, m] = x.useState({}), h = Wr(t, f), g = Array.from(u.layers), [_] = [...u.layersWithOutsidePointerEventsDisabled].slice(-1), v = _ ? g.indexOf(_) : -1, y = d ? g.indexOf(d) : -1, b = u.layersWithOutsidePointerEventsDisabled.size > 0, C = y >= v, w = x.useRef(!1), ee = Wi((e) => {
		a?.(e), s?.(e), e.defaultPrevented || c?.();
	}, {
		ownerDocument: p,
		deferPointerDownOutside: r,
		isDeferredPointerDownOutsideRef: w,
		dismissableSurfaces: u.dismissableSurfaces,
		shouldHandlePointerDownOutside: x.useCallback((e) => {
			if (!(e instanceof Node)) return !1;
			let t = [...u.branches].some((t) => t.contains(e));
			return C && !t;
		}, [u.branches, C])
	}), te = Gi((e) => {
		if (r && w.current) return;
		let t = e.target;
		[...u.branches].some((e) => e.contains(t)) || (o?.(e), s?.(e), e.defaultPrevented || c?.());
	}, p), T = d ? y === g.length - 1 : !1, E = L((e) => {
		e.key === "Escape" && (i?.(e), !e.defaultPrevented && c && (e.preventDefault(), c()));
	});
	return x.useEffect(() => {
		if (T) return p.addEventListener("keydown", E, { capture: !0 }), () => p.removeEventListener("keydown", E, { capture: !0 });
	}, [
		p,
		T,
		E
	]), x.useEffect(() => {
		if (d) return n && (u.layersWithOutsidePointerEventsDisabled.size === 0 && (zi = p.body.style.pointerEvents, p.body.style.pointerEvents = "none"), u.layersWithOutsidePointerEventsDisabled.add(d)), u.layers.add(d), Ki(), () => {
			n && (u.layersWithOutsidePointerEventsDisabled.delete(d), u.layersWithOutsidePointerEventsDisabled.size === 0 && (p.body.style.pointerEvents = zi));
		};
	}, [
		d,
		p,
		n,
		u
	]), x.useEffect(() => () => {
		d && (u.layers.delete(d), u.layersWithOutsidePointerEventsDisabled.delete(d), Ki());
	}, [d, u]), x.useEffect(() => {
		let e = /* @__PURE__ */ z(() => m({}), "handleUpdate");
		return document.addEventListener(Ii, e), () => document.removeEventListener(Ii, e);
	}, []), /* @__PURE__ */ (0, S.jsx)(Mi.div, {
		...l,
		ref: h,
		style: {
			pointerEvents: b ? C ? "auto" : "none" : void 0,
			...e.style
		},
		onFocusCapture: Fr(e.onFocusCapture, te.onFocusCapture),
		onBlurCapture: Fr(e.onBlurCapture, te.onBlurCapture),
		onPointerDownCapture: Fr(e.onPointerDownCapture, ee.onPointerDownCapture)
	});
}, "DismissableLayer"));
function Hi() {
	let e = x.useContext(Bi), [t, n] = x.useState(null);
	return x.useEffect(() => {
		if (t) return e.dismissableSurfaces.add(t), () => {
			e.dismissableSurfaces.delete(t);
		};
	}, [t, e.dismissableSurfaces]), n;
}
z(Hi, "useDismissableLayerSurface");
var Ui = /* @__PURE__ */ z(() => !0, "IS_TRUE");
function Wi(e, t) {
	let { ownerDocument: n = globalThis?.document, deferPointerDownOutside: r = !1, isDeferredPointerDownOutsideRef: i, dismissableSurfaces: a, shouldHandlePointerDownOutside: o = Ui } = t, s = L(e), c = x.useRef(!1), l = x.useRef(!1), u = x.useRef(/* @__PURE__ */ new Map()), d = x.useRef(() => {});
	return x.useEffect(() => {
		function e() {
			l.current = !1, i.current = !1, u.current.clear();
		}
		z(e, "resetOutsideInteraction");
		function t() {
			return Array.from(u.current.values()).some(Boolean);
		}
		z(t, "isOutsideInteractionIntercepted");
		function f(e) {
			if (!l.current) return;
			let t = e.target;
			t instanceof Node && [...a].some((e) => e.contains(t)) || u.current.set(e.type, !0), e.type === "click" && window.setTimeout(() => {
				l.current && d.current();
			}, 0);
		}
		z(f, "handleInteractionCapture");
		function p(e) {
			l.current && u.current.set(e.type, !1);
		}
		z(p, "handleInteractionBubble");
		let m = /* @__PURE__ */ z((a) => {
			if (a.target && !c.current) {
				let f = function() {
					n.removeEventListener("click", d.current);
					let r = t();
					e(), r || qi(Li, s, p, { discrete: !0 });
				};
				if (z(f, "handleAndDispatchPointerDownOutsideEvent"), !o(a.target)) {
					n.removeEventListener("click", d.current), e(), c.current = !1;
					return;
				}
				let p = { originalEvent: a };
				l.current = !0, i.current = r && a.button === 0, u.current.clear(), !r || a.button !== 0 ? f() : (n.removeEventListener("click", d.current), d.current = f, n.addEventListener("click", d.current, { once: !0 }));
			} else n.removeEventListener("click", d.current), e();
			c.current = !1;
		}, "handlePointerDown"), h = [
			"pointerup",
			"mousedown",
			"mouseup",
			"touchstart",
			"touchend",
			"click"
		];
		for (let e of h) n.addEventListener(e, f, !0), n.addEventListener(e, p);
		let g = window.setTimeout(() => {
			n.addEventListener("pointerdown", m);
		}, 0);
		return () => {
			window.clearTimeout(g), n.removeEventListener("pointerdown", m), n.removeEventListener("click", d.current);
			for (let e of h) n.removeEventListener(e, f, !0), n.removeEventListener(e, p);
		};
	}, [
		n,
		s,
		r,
		i,
		a,
		o
	]), { onPointerDownCapture: /* @__PURE__ */ z(() => c.current = !0, "onPointerDownCapture") };
}
z(Wi, "usePointerDownOutside");
function Gi(e, t = globalThis?.document) {
	let n = L(e), r = x.useRef(!1);
	return x.useEffect(() => {
		let e = /* @__PURE__ */ z((e) => {
			e.target && !r.current && qi(Ri, n, { originalEvent: e }, { discrete: !1 });
		}, "handleFocus");
		return t.addEventListener("focusin", e), () => t.removeEventListener("focusin", e);
	}, [t, n]), {
		onFocusCapture: /* @__PURE__ */ z(() => r.current = !0, "onFocusCapture"),
		onBlurCapture: /* @__PURE__ */ z(() => r.current = !1, "onBlurCapture")
	};
}
z(Gi, "useFocusOutside");
function Ki() {
	let e = new CustomEvent(Ii);
	document.dispatchEvent(e);
}
z(Ki, "dispatchUpdate");
function qi(e, t, n, { discrete: r }) {
	let i = n.originalEvent.target, a = new CustomEvent(e, {
		bubbles: !1,
		cancelable: !0,
		detail: n
	});
	t && i.addEventListener(e, t, { once: !0 }), r ? Ni(i, a) : i.dispatchEvent(a);
}
z(qi, "handleAndDispatchCustomEvent");
// node_modules/@radix-ui/react-focus-scope/dist/index.mjs
var Ji = Object.defineProperty, B = (e, t) => Ji(e, "name", {
	value: t,
	configurable: !0
}), Yi = "focusScope.autoFocusOnMount", Xi = "focusScope.autoFocusOnUnmount", Zi = {
	bubbles: !1,
	cancelable: !0
}, Qi = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ B(function(e, t) {
	let { loop: n = !1, trapped: r = !1, onMountAutoFocus: i, onUnmountAutoFocus: a, ...o } = e, [s, c] = x.useState(null), l = L(i), u = L(a), d = x.useRef(null), f = Wr(t, c), p = x.useRef({
		paused: !1,
		pause() {
			this.paused = !0;
		},
		resume() {
			this.paused = !1;
		}
	}).current;
	x.useEffect(() => {
		if (r) {
			let e = function(e) {
				if (p.paused || !s) return;
				let t = e.target;
				s.contains(t) ? d.current = t : aa(d.current, { select: !0 });
			}, t = function(e) {
				if (p.paused || !s) return;
				let t = e.relatedTarget;
				t !== null && (s.contains(t) || aa(d.current, { select: !0 }));
			}, n = function(e) {
				if (document.activeElement === document.body) for (let t of e) t.removedNodes.length > 0 && aa(s);
			};
			B(e, "handleFocusIn"), B(t, "handleFocusOut"), B(n, "handleMutations"), document.addEventListener("focusin", e), document.addEventListener("focusout", t);
			let r = new MutationObserver(n);
			return s && r.observe(s, {
				childList: !0,
				subtree: !0
			}), () => {
				document.removeEventListener("focusin", e), document.removeEventListener("focusout", t), r.disconnect();
			};
		}
	}, [
		r,
		s,
		p.paused
	]), x.useEffect(() => {
		if (s) {
			oa.add(p);
			let e = document.activeElement;
			if (!s.contains(e)) {
				let t = new CustomEvent(Yi, Zi);
				s.addEventListener(Yi, l), s.dispatchEvent(t), t.defaultPrevented || ($i(la(ta(s)), { select: !0 }), document.activeElement === e && aa(s));
			}
			return () => {
				s.removeEventListener(Yi, l), setTimeout(() => {
					let t = new CustomEvent(Xi, Zi);
					s.addEventListener(Xi, u), s.dispatchEvent(t), t.defaultPrevented || aa(e ?? document.body, { select: !0 }), s.removeEventListener(Xi, u), oa.remove(p);
				}, 0);
			};
		}
	}, [
		s,
		l,
		u,
		p
	]);
	let m = x.useCallback((e) => {
		if (!n && !r || p.paused) return;
		let t = e.key === "Tab" && !e.altKey && !e.ctrlKey && !e.metaKey, i = document.activeElement;
		if (t && i) {
			let t = e.currentTarget, [r, a] = ea(t);
			r && a ? !e.shiftKey && i === a ? (e.preventDefault(), n && aa(r, { select: !0 })) : e.shiftKey && i === r && (e.preventDefault(), n && aa(a, { select: !0 })) : i === t && e.preventDefault();
		}
	}, [
		n,
		r,
		p.paused
	]);
	return /* @__PURE__ */ (0, S.jsx)(Mi.div, {
		tabIndex: -1,
		...o,
		ref: f,
		onKeyDown: m
	});
}, "FocusScope"));
function $i(e, { select: t = !1 } = {}) {
	let n = document.activeElement;
	for (let r of e) if (aa(r, { select: t }), document.activeElement !== n) return;
}
B($i, "focusFirst");
function ea(e) {
	let t = ta(e);
	return [na(t, e), na(t.reverse(), e)];
}
B(ea, "getTabbableEdges");
function ta(e) {
	let t = [], n = document.createTreeWalker(e, NodeFilter.SHOW_ELEMENT, { acceptNode: /* @__PURE__ */ B((e) => {
		let t = e.tagName === "INPUT" && e.type === "hidden";
		return e.disabled || e.hidden || t ? NodeFilter.FILTER_SKIP : e.tabIndex >= 0 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
	}, "acceptNode") });
	for (; n.nextNode();) t.push(n.currentNode);
	return t;
}
B(ta, "getTabbableCandidates");
function na(e, t) {
	let n = typeof t.checkVisibility == "function" && t.checkVisibility({ checkVisibilityCSS: !0 });
	for (let r of e) if (!(n ? !r.checkVisibility({ checkVisibilityCSS: !0 }) : ra(r, { upTo: t }))) return r;
}
B(na, "findVisible");
function ra(e, { upTo: t }) {
	if (getComputedStyle(e).visibility === "hidden") return !0;
	for (; e;) {
		if (t !== void 0 && e === t) return !1;
		if (getComputedStyle(e).display === "none") return !0;
		e = e.parentElement;
	}
	return !1;
}
B(ra, "isHidden");
function ia(e) {
	return e instanceof HTMLInputElement && "select" in e;
}
B(ia, "isSelectableInput");
function aa(e, { select: t = !1 } = {}) {
	if (e && e.focus) {
		let n = document.activeElement;
		e.focus({ preventScroll: !0 }), e !== n && ia(e) && t && e.select();
	}
}
B(aa, "focus");
var oa = sa();
function sa() {
	let e = [];
	return {
		add(t) {
			let n = e[0];
			t !== n && n?.pause(), e = ca(e, t), e.unshift(t);
		},
		remove(t) {
			e = ca(e, t), e[0]?.resume();
		}
	};
}
B(sa, "createFocusScopesStack");
function ca(e, t) {
	let n = [...e], r = n.indexOf(t);
	return r !== -1 && n.splice(r, 1), n;
}
B(ca, "arrayRemove");
function la(e) {
	return e.filter((e) => e.tagName !== "A");
}
B(la, "removeLinks");
// node_modules/@radix-ui/react-portal/dist/index.mjs
var ua = Object.defineProperty, da = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ ((e, t) => ua(e, "name", {
	value: t,
	configurable: !0
}))(function(e, t) {
	let { container: n, ...r } = e, [i, a] = x.useState(!1);
	Xr(() => a(!0), []);
	let o = n || i && globalThis?.document?.body;
	return o ? y.createPortal(/* @__PURE__ */ (0, S.jsx)(Mi.div, {
		...r,
		ref: t
	}), o) : null;
}, "Portal")), fa = Object.defineProperty, pa = (e, t) => fa(e, "name", {
	value: t,
	configurable: !0
});
function ma(e, t) {
	return x.useReducer((e, n) => t[e][n] ?? e, e);
}
pa(ma, "useStateMachine");
var ha = /* @__PURE__ */ pa((e) => {
	let { present: t, children: n } = e, r = ga(t), i = typeof n == "function" ? n({ present: r.isPresent }) : x.Children.only(n), a = va(r.ref, ba(i));
	return typeof n == "function" || r.isPresent ? x.cloneElement(i, { ref: a }) : null;
}, "Presence");
function ga(e) {
	let [t, n] = x.useState(), r = x.useRef(null), i = x.useRef(e), a = x.useRef("none"), o = x.useRef(void 0), [s, c] = ma(e ? "mounted" : "unmounted", {
		mounted: {
			UNMOUNT: "unmounted",
			ANIMATION_OUT: "unmountSuspended"
		},
		unmountSuspended: {
			MOUNT: "mounted",
			ANIMATION_END: "unmounted"
		},
		unmounted: { MOUNT: "mounted" }
	});
	return x.useEffect(() => {
		s === "mounted" ? (a.current = o.current ?? ya(r.current), o.current = void 0) : a.current = "none";
	}, [s]), Xr(() => {
		let t = r.current, n = i.current;
		if (n !== e) {
			let r = a.current, s = ya(t);
			e ? (o.current = s, c("MOUNT")) : s === "none" || t?.display === "none" ? c("UNMOUNT") : c(n && r !== s ? "ANIMATION_OUT" : "UNMOUNT"), i.current = e;
		}
	}, [e, c]), Xr(() => {
		if (t) {
			let e, n = t.ownerDocument.defaultView ?? window, o = /* @__PURE__ */ pa((a) => {
				let o = ya(r.current).includes(CSS.escape(a.animationName));
				if (a.target === t && o && (c("ANIMATION_END"), !i.current)) {
					let r = t.style.animationFillMode;
					t.style.animationFillMode = "forwards", e = n.setTimeout(() => {
						t.style.animationFillMode === "forwards" && (t.style.animationFillMode = r);
					});
				}
			}, "handleAnimationEnd"), s = /* @__PURE__ */ pa((e) => {
				e.target === t && (a.current = ya(r.current));
			}, "handleAnimationStart");
			return t.addEventListener("animationstart", s), t.addEventListener("animationcancel", o), t.addEventListener("animationend", o), () => {
				n.clearTimeout(e), t.removeEventListener("animationstart", s), t.removeEventListener("animationcancel", o), t.removeEventListener("animationend", o);
			};
		}
		c("ANIMATION_END");
	}, [t, c]), {
		isPresent: ["mounted", "unmountSuspended"].includes(s),
		ref: x.useCallback((e) => {
			if (e) {
				let t = getComputedStyle(e);
				r.current = t, o.current = ya(t);
			} else r.current = null;
			n(e);
		}, [])
	};
}
pa(ga, "usePresence");
function _a(e, t) {
	if (typeof e == "function") return e(t);
	e != null && (e.current = t);
}
pa(_a, "setRef");
function va(...e) {
	let t = x.useRef(e);
	return t.current = e, x.useCallback((e) => {
		let n = t.current, r = !1, i = n.map((t) => {
			let n = _a(t, e);
			return !r && typeof n == "function" && (r = !0), n;
		});
		if (r) return () => {
			for (let e = 0; e < i.length; e++) {
				let t = i[e];
				typeof t == "function" ? t() : _a(n[e], null);
			}
		};
	}, []);
}
pa(va, "useStableComposedRefs");
function ya(e) {
	return e?.animationName || "none";
}
pa(ya, "getAnimationName");
function ba(e) {
	let t = Object.getOwnPropertyDescriptor(e.props, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning;
	return n ? e.ref : (t = Object.getOwnPropertyDescriptor(e, "ref")?.get, n = t && "isReactWarning" in t && t.isReactWarning, n ? e.props.ref : e.props.ref || e.ref);
}
pa(ba, "getElementRef");
// node_modules/@radix-ui/react-focus-guards/dist/index.mjs
var xa = Object.defineProperty, Sa = (e, t) => xa(e, "name", {
	value: t,
	configurable: !0
}), Ca = 0, wa = null;
function Ta(e) {
	return Ea(), e.children;
}
Sa(Ta, "FocusGuards");
function Ea() {
	x.useEffect(() => {
		wa ||= {
			start: Da(),
			end: Da()
		};
		let { start: e, end: t } = wa;
		return document.body.firstElementChild !== e && document.body.insertAdjacentElement("afterbegin", e), document.body.lastElementChild !== t && document.body.insertAdjacentElement("beforeend", t), Ca++, () => {
			Ca === 1 && (wa?.start.remove(), wa?.end.remove(), wa = null), Ca = Math.max(0, Ca - 1);
		};
	}, []);
}
Sa(Ea, "useFocusGuards");
function Da() {
	let e = document.createElement("span");
	return e.setAttribute("data-radix-focus-guard", ""), e.tabIndex = 0, e.style.outline = "none", e.style.opacity = "0", e.style.position = "fixed", e.style.pointerEvents = "none", e;
}
Sa(Da, "createFocusGuard");
// node_modules/aria-hidden/dist/es2015/index.js
var Oa = function(e) {
	return typeof document > "u" ? null : (Array.isArray(e) ? e[0] : e).ownerDocument.body;
}, ka = /* @__PURE__ */ new WeakMap(), Aa = /* @__PURE__ */ new WeakMap(), ja = {}, Ma = 0, Na = function(e) {
	return e && (e.host || Na(e.parentNode));
}, Pa = function(e, t) {
	return t.map(function(t) {
		if (e.contains(t)) return t;
		var n = Na(t);
		return n && e.contains(n) ? n : (console.error("aria-hidden", t, "in not contained inside", e, ". Doing nothing"), null);
	}).filter(function(e) {
		return !!e;
	});
}, Fa = function(e, t, n, r) {
	var i = Pa(t, Array.isArray(e) ? e : [e]);
	ja[n] || (ja[n] = /* @__PURE__ */ new WeakMap());
	var a = ja[n], o = [], s = /* @__PURE__ */ new Set(), c = new Set(i), l = function(e) {
		e && !s.has(e) && (s.add(e), l(e.parentNode));
	};
	i.forEach(l);
	var u = function(e) {
		e && !c.has(e) && Array.prototype.forEach.call(e.children, function(e) {
			if (s.has(e)) u(e);
			else try {
				var t = e.getAttribute(r), i = t !== null && t !== "false", c = (ka.get(e) || 0) + 1, l = (a.get(e) || 0) + 1;
				ka.set(e, c), a.set(e, l), o.push(e), c === 1 && i && Aa.set(e, !0), l === 1 && e.setAttribute(n, "true"), i || e.setAttribute(r, "true");
			} catch (t) {
				console.error("aria-hidden: cannot operate on ", e, t);
			}
		});
	};
	return u(t), s.clear(), Ma++, function() {
		o.forEach(function(e) {
			var t = ka.get(e) - 1, i = a.get(e) - 1;
			ka.set(e, t), a.set(e, i), t || (Aa.has(e) || e.removeAttribute(r), Aa.delete(e)), i || e.removeAttribute(n);
		}), Ma--, Ma || (ka = /* @__PURE__ */ new WeakMap(), ka = /* @__PURE__ */ new WeakMap(), Aa = /* @__PURE__ */ new WeakMap(), ja = {});
	};
}, Ia = function(e, t, n) {
	n === void 0 && (n = "data-aria-hidden");
	var r = Array.from(Array.isArray(e) ? e : [e]), i = t || Oa(e);
	return i ? (r.push.apply(r, Array.from(i.querySelectorAll("[aria-live], script"))), Fa(r, i, n, "aria-hidden")) : function() {
		return null;
	};
}, La = Object.defineProperty, Ra = (e, t) => La(e, "name", {
	value: t,
	configurable: !0
}), za = "Dialog", [Ba, Va] = /* @__PURE__ */ Jr(za), [Ha, Ua] = Ba(za), Wa = /* @__PURE__ */ Ra((e) => {
	let { __scopeDialog: t, children: n, open: r, defaultOpen: i, onOpenChange: a, modal: o = !0 } = e, s = x.useRef(null), c = x.useRef(null), [l, u] = ui({
		prop: r,
		defaultProp: i ?? !1,
		onChange: a,
		caller: za
	}), [d, f] = x.useState(0), [p, m] = x.useState(0);
	return /* @__PURE__ */ (0, S.jsx)(Ha, {
		scope: t,
		triggerRef: s,
		contentRef: c,
		contentId: ti(),
		titleId: ti(),
		descriptionId: ti(),
		titlePresent: d > 0,
		descriptionPresent: p > 0,
		setTitleCount: f,
		setDescriptionCount: m,
		open: l,
		onOpenChange: u,
		onOpenToggle: x.useCallback(() => u((e) => !e), [u]),
		modal: o,
		children: n
	});
}, "Dialog"), Ga = "DialogPortal", [Ka, qa] = Ba(Ga, { forceMount: void 0 }), Ja = /* @__PURE__ */ Ra((e) => {
	let { __scopeDialog: t, forceMount: n, children: r, container: i } = e, a = Ua(Ga, t);
	return /* @__PURE__ */ (0, S.jsx)(Ka, {
		scope: t,
		forceMount: n,
		children: x.Children.map(r, (e) => /* @__PURE__ */ (0, S.jsx)(ha, {
			present: n || a.open,
			children: /* @__PURE__ */ (0, S.jsx)(da, {
				asChild: !0,
				container: i,
				children: e
			})
		}))
	});
}, "DialogPortal"), Ya = "DialogContent", Xa = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ Ra(function(e, t) {
	let n = qa(Ya, e.__scopeDialog), { forceMount: r = n.forceMount, ...i } = e, a = Ua(Ya, e.__scopeDialog);
	return /* @__PURE__ */ (0, S.jsx)(ha, {
		present: r || a.open,
		children: a.modal ? /* @__PURE__ */ (0, S.jsx)(Za, {
			...i,
			ref: t
		}) : /* @__PURE__ */ (0, S.jsx)(Qa, {
			...i,
			ref: t
		})
	});
}, "DialogContent")), Za = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ Ra(function(e, t) {
	let n = Ua(Ya, e.__scopeDialog), r = x.useRef(null), i = Wr(t, n.contentRef, r);
	return x.useEffect(() => {
		let e = r.current;
		if (e) return Ia(e);
	}, []), /* @__PURE__ */ (0, S.jsx)($a, {
		...e,
		ref: i,
		trapFocus: n.open,
		disableOutsidePointerEvents: n.open,
		onCloseAutoFocus: Fr(e.onCloseAutoFocus, (e) => {
			e.preventDefault(), n.triggerRef.current?.focus();
		}),
		onPointerDownOutside: Fr(e.onPointerDownOutside, (e) => {
			let t = e.detail.originalEvent, n = t.button === 0 && t.ctrlKey === !0;
			(t.button === 2 || n) && e.preventDefault();
		}),
		onFocusOutside: Fr(e.onFocusOutside, (e) => e.preventDefault())
	});
}, "DialogContentModal")), Qa = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ Ra(function(e, t) {
	let n = Ua(Ya, e.__scopeDialog), r = x.useRef(!1), i = x.useRef(!1);
	return /* @__PURE__ */ (0, S.jsx)($a, {
		...e,
		ref: t,
		trapFocus: !1,
		disableOutsidePointerEvents: !1,
		onCloseAutoFocus: (t) => {
			e.onCloseAutoFocus?.(t), t.defaultPrevented || (r.current || n.triggerRef.current?.focus(), t.preventDefault()), r.current = !1, i.current = !1;
		},
		onInteractOutside: (t) => {
			e.onInteractOutside?.(t), t.defaultPrevented || (r.current = !0, t.detail.originalEvent.type === "pointerdown" && (i.current = !0));
			let a = t.target;
			n.triggerRef.current?.contains(a) && t.preventDefault(), t.detail.originalEvent.type === "focusin" && i.current && t.preventDefault();
		}
	});
}, "DialogContentNonModal")), $a = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ Ra(function(e, t) {
	let { __scopeDialog: n, trapFocus: r, onOpenAutoFocus: i, onCloseAutoFocus: a, ...o } = e, s = Ua(Ya, n);
	return Ea(), /* @__PURE__ */ (0, S.jsx)(S.Fragment, { children: /* @__PURE__ */ (0, S.jsx)(Qi, {
		asChild: !0,
		loop: !0,
		trapped: r,
		onMountAutoFocus: i,
		onUnmountAutoFocus: a,
		children: /* @__PURE__ */ (0, S.jsx)(Vi, {
			role: "dialog",
			id: s.contentId,
			"aria-describedby": s.descriptionPresent ? s.descriptionId : void 0,
			"aria-labelledby": s.titlePresent ? s.titleId : void 0,
			"data-state": no(s.open),
			...o,
			ref: t,
			deferPointerDownOutside: !0,
			onDismiss: () => s.onOpenChange(!1)
		})
	}) });
}, "DialogContentImpl")), eo = "DialogTitle", to = /* @__PURE__ */ x.forwardRef(/* @__PURE__ */ Ra(function(e, t) {
	let { __scopeDialog: n, ...r } = e, i = Ua(eo, n), { setTitleCount: a } = i;
	return Xr(() => (a((e) => e + 1), () => a((e) => e - 1)), [a]), /* @__PURE__ */ (0, S.jsx)(Mi.h2, {
		id: i.titleId,
		...r,
		ref: t
	});
}, "DialogTitle"));
function no(e) {
	return e ? "open" : "closed";
}
Ra(no, "getState");
// src/ui/quick-entry.ts
var ro = {
	今天: 0,
	明天: 1,
	后天: 2,
	today: 0,
	tomorrow: 1,
	"day after tomorrow": 2
}, io = /^(?:(下)?(?:周|星期)([一二三四五六日天])|(next )?(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?))$/, ao = /^(?:(上午|下午|晚上)\s*)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/, oo = /^(今天|明天|后天|(?:下)?(?:周|星期)[一二三四五六日天]|\d{4}-\d{2}-\d{2}T)(.+)$/i, so = {
	紧急: "urgent",
	高: "high",
	中: "medium",
	低: "low"
};
function co(e, t) {
	if (Te(e)) return e;
	if (Object.hasOwn(ro, e)) return De(t, ro[e]);
	let n = io.exec(e);
	if (!n) return;
	let r = (n[2] ? "一二三四五六日".indexOf(n[2] === "天" ? "日" : n[2]) : [
		"mon",
		"tue",
		"wed",
		"thu",
		"fri",
		"sat",
		"sun"
	].indexOf(n[4].slice(0, 3))) - ((/* @__PURE__ */ new Date(t + "T00:00Z")).getUTCDay() + 6) % 7;
	return De(t, n[1] || n[3] || r < 0 ? r + 7 : r);
}
function lo(e) {
	let t = ao.exec(e);
	if (!t) return;
	let [, n, r, i, a] = t;
	if (!i && !n && !a || n && a) return;
	let o = Number(r), s = Number(i ?? "00"), c = n || a;
	if (s > 59 || (c ? o < 1 || o > 12 : o > 23)) return;
	let l = n === "晚上" && o === 12, u = !l && [
		"下午",
		"晚上",
		"pm"
	].includes(c), d = c ? o % 12 + (u ? 12 : 0) : o;
	return {
		time: String(d).padStart(2, "0") + ":" + String(s).padStart(2, "0"),
		nextDay: l
	};
}
function uo(e, t) {
	let n = e.toLowerCase(), r = /^\/workspace (\S+)$/i.exec(e);
	if (r) return {
		kind: "workspace",
		value: r[1]
	};
	if (/^@[\p{L}\p{N}_.\/:\\-]+$/u.test(e)) return {
		kind: "target",
		value: e.slice(1)
	};
	if (/^#[\p{L}\p{N}_-]+$/u.test(e) && !/^#\d+$/.test(e)) return {
		kind: "tag",
		value: e
	};
	if (n.startsWith("!")) {
		let e = n.slice(1), t = Ue.find((t) => t === e) ?? (Object.hasOwn(so, e) ? so[e] : void 0);
		if (t) return {
			kind: "priority",
			value: t
		};
	}
	let i = /^(?:提前\s*|remind )(\d+)\s*(m|h|d|分钟|小时|天)$/.exec(n);
	if (i) {
		let e = Number(i[1]) * (["d", "天"].includes(i[2]) ? 1440 : ["h", "小时"].includes(i[2]) ? 60 : 1);
		return Pe(e) ? {
			kind: "reminder",
			value: e
		} : { kind: "unknown" };
	}
	let a = co(n, t);
	if (a && Te(a)) return {
		kind: "deadline",
		day: a
	};
	let o = lo(n);
	if (o) return {
		kind: "deadline",
		clock: o
	};
	let s = oo.exec(n);
	if (s) {
		let e = co(s[1].replace(/t$/, ""), t), n = lo(s[2].trim());
		if (Te(e) && n) return {
			kind: "deadline",
			day: e,
			clock: n
		};
	}
	if (/^\S+$/.test(e) && /^(?:[#@!~\/]|提前|(?:今天|明天|后天|下?周|上午|下午|晚上)\S|\d{4}-\d{2}-\d{2}|\d{1,2}:)/.test(e)) return { kind: "unknown" };
}
function fo(e, t) {
	let n = (t) => t?.toLowerCase() === e.value.toLowerCase(), { projects: r } = t, i = (e) => Yt(e, r.filter((t) => t.hostId === e.hostId));
	return e.kind === "workspace" ? r.flatMap((e) => e.workspaces.filter((e) => n(e.name) || n(e.branch) || n(e.path)).map((t) => ({
		kind: "workspace",
		key: et(e.hostId, e.id, t.id),
		parent: $e(e.hostId, e.id),
		label: i(e) + " › " + Xt(t, e.workspaces) + " · " + e.hostId
	}))) : [
		...t.prefs.lists.filter((e) => n(e.title)).map((e) => ({
			kind: "list",
			key: e.id,
			label: e.title
		})),
		...un(t).filter(n).map((e) => ({
			kind: "label",
			key: "p:" + e,
			label: e
		})),
		...r.filter((e) => n(e.name) || n(e.path)).map((e) => ({
			kind: "project",
			key: $e(e.hostId, e.id),
			label: i(e) + " · " + e.hostId
		}))
	];
}
function V(e, t, n) {
	let r = {
		source: e,
		now: t,
		form: {
			...jt,
			text: e
		},
		list: Dt(n.prefs).id,
		unrecognized: [],
		references: []
	};
	if (/[\r\n]/.test(e)) return r;
	let i = Ee(t), a = [...e.matchAll(/\S+/g)], o = [], s = a.length;
	for (; s > 0;) {
		let t = a[s - 1], n = !1;
		for (let r = Math.max(0, s - 4); r < s; r++) {
			let c = e.slice(a[r].index, t.index + t[0].length), l = uo(c.replace(/\s+/g, " "), i);
			if (l) {
				o.push({
					token: c,
					marker: l
				}), s = r, n = !0;
				break;
			}
		}
		if (!n) break;
	}
	o.reverse();
	let c, l, u, d, f = [], p = /* @__PURE__ */ new Set(), m = /* @__PURE__ */ new Set(), { form: h } = r;
	if (o.forEach(({ token: e, marker: t }, i) => {
		switch (t.kind) {
			case "target":
			case "workspace": {
				let i = m.has(t.kind) ? [] : fo(t, n);
				if (!i.length) break;
				m.add(t.kind), r.references.push({
					token: e,
					choices: i
				});
				return;
			}
			case "tag":
				f.push(t.value);
				return;
			case "priority":
				if (u !== void 0) break;
				u = t.value;
				return;
			case "deadline":
				if (c && t.day || l && t.clock) break;
				c ??= t.day, l ??= t.clock;
				return;
			case "reminder":
				if (d) break;
				d = {
					index: i,
					value: t.value
				};
				return;
		}
		p.add(i);
	}), l) {
		let { time: e, nextDay: n } = l, r = (c && n ? De(c, 1) : c ?? i) + "T" + e, a = ke(r);
		!c && a.length && a.every((e) => e <= t) && (r = De(i, 1) + "T" + e), h.deadline = Ae(r), h.remindBeforeMinutes = d?.value;
	} else c && (h.deadline = {
		kind: "day",
		day: c
	}), d && p.add(d.index);
	return r.unrecognized = o.filter((e, t) => p.has(t)).map((e) => e.token), h.text = [s ? e.slice(0, a[s - 1].index + a[s - 1][0].length).trim() : "", ...r.unrecognized].filter(Boolean).join(" "), h.tags = lt(f).join(", "), h.priority = u ?? jt.priority, r;
}
function H(e, t) {
	let { binding: n } = e.form;
	return t.prefs.lists.some((t) => t.id === e.list) && (!n || (n.kind === "project" ? !!Zt(t.projects, n) : !!Qt(t.projects, n)));
}
function po(e, t) {
	let { deadline: n } = e.form;
	return n.kind === "instant" ? n.at <= t : n.kind === "day" && !!n.day && ze(Ee(t), n.day) < 0;
}
// src/ui/task-dialog.tsx
function mo({ label: e, children: t }) {
	return /* @__PURE__ */ (0, S.jsxs)("label", {
		className: "form-field",
		children: [/* @__PURE__ */ (0, S.jsx)("span", {
			className: "field-label",
			children: e
		}), t]
	});
}
function ho({ value: e, className: t = "", ...n }) {
	let r = ee(), i = (0, x.useRef)(null);
	return (0, x.useLayoutEffect)(() => {
		i.current && i.current.value !== e && (i.current.value = e);
	}, [e]), /* @__PURE__ */ (0, S.jsx)("input", {
		...n,
		ref: i,
		defaultValue: e,
		className: `field ${t}`,
		onInput: (e) => r?.input(e.currentTarget)
	});
}
function go({ value: e, ...t }) {
	let n = ee(), r = (0, x.useRef)(null);
	return (0, x.useLayoutEffect)(() => {
		r.current && r.current.value !== e && (r.current.value = e);
	}, [e]), /* @__PURE__ */ (0, S.jsx)("textarea", {
		...t,
		ref: r,
		defaultValue: e,
		className: "field textarea",
		onInput: (e) => n?.input(e.currentTarget)
	});
}
function _o({ className: e = "", ...t }) {
	return /* @__PURE__ */ (0, S.jsx)(T, {
		...t,
		className: `button ${e}`
	});
}
function vo({ kind: e }) {
	return /* @__PURE__ */ (0, S.jsx)("svg", {
		className: "icon",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		focusable: "false",
		dangerouslySetInnerHTML: { __html: he[e] }
	});
}
function yo({ act: e, scope: t, value: n, selected: r, children: i }) {
	return /* @__PURE__ */ (0, S.jsxs)(T, {
		className: "menu-item check-item",
		role: "menuitemradio",
		"aria-checked": r,
		act: e,
		scope: t,
		value: n,
		tabIndex: -1,
		children: [/* @__PURE__ */ (0, S.jsx)("span", {
			className: "tick",
			children: r && /* @__PURE__ */ (0, S.jsx)(vo, { kind: "check" })
		}), /* @__PURE__ */ (0, S.jsx)("span", {
			className: "grow truncate",
			children: i
		})]
	});
}
function bo({ state: e, form: t, scope: n, t: r }) {
	let i = t.binding, a = e.popover === "pick-project" && e.pickScope === n, o = i ? `${i.projectName}${i.kind === "workspace" ? ` › ${i.workspaceName}` : ""}${Zt(e.projects, i) ? ` · ${i.hostId}` : ` (${r("not listed")})`}` : t.custom ? t.customProject || r("Other name…") : t.project || r("Not bound"), s = un(e);
	return t.project && !i && !t.custom && !s.includes(t.project) && s.push(t.project), /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "anchor picker-anchor",
		children: [/* @__PURE__ */ (0, S.jsxs)(T, {
			className: "field picker-trigger",
			act: "pick-project-toggle",
			scope: n,
			popup: "menu",
			"aria-label": `${r("Project")}: ${o}`,
			"aria-haspopup": "menu",
			"aria-expanded": a,
			children: [/* @__PURE__ */ (0, S.jsx)("span", {
				className: "grow scope-value",
				children: o
			}), /* @__PURE__ */ (0, S.jsx)(vo, { kind: "chevron" })]
		}), a && /* @__PURE__ */ (0, S.jsxs)(ve, {
			className: "picker-popover",
			label: r("Project"),
			children: [
				/* @__PURE__ */ (0, S.jsx)(yo, {
					act: "pick-project",
					scope: n,
					value: "none",
					selected: !i && !t.custom && !t.project,
					children: r("Not bound")
				}),
				e.projects.length > 0 && /* @__PURE__ */ (0, S.jsx)("div", {
					className: "menu-head",
					children: /* @__PURE__ */ (0, S.jsx)("span", {
						className: "menu-title",
						children: r("Orca projects")
					})
				}),
				e.projects.map((t) => /* @__PURE__ */ (0, S.jsxs)(yo, {
					act: "pick-project",
					scope: n,
					value: $e(t.hostId, t.id),
					selected: !!i && i.hostId === t.hostId && i.projectId === t.id,
					children: [
						Yt(t, e.projects.filter((e) => e.hostId === t.hostId)),
						" · ",
						t.hostId
					]
				}, $e(t.hostId, t.id))),
				s.length > 0 && /* @__PURE__ */ (0, S.jsx)("div", {
					className: "menu-head",
					children: /* @__PURE__ */ (0, S.jsx)("span", {
						className: "menu-title",
						children: r("Text labels (not bound)")
					})
				}),
				s.map((e) => /* @__PURE__ */ (0, S.jsx)(yo, {
					act: "pick-project",
					scope: n,
					value: "p:" + e,
					selected: !i && !t.custom && t.project === e,
					children: e
				}, e)),
				/* @__PURE__ */ (0, S.jsx)("div", { className: "menu-rule" }),
				/* @__PURE__ */ (0, S.jsx)(yo, {
					act: "pick-project",
					scope: n,
					value: "other",
					selected: t.custom,
					children: r("Other name…")
				})
			]
		})]
	});
}
function xo({ state: e, form: t, scope: n, t: r }) {
	let i = t.binding;
	if (!i) return null;
	let a = Zt(e.projects, i), o = a?.workspaces ?? [], s = Qt(e.projects, i), c = i.kind === "workspace" ? et(i.hostId, i.projectId, i.workspaceId) : "", l = i.kind === "workspace" ? s ? Xt(s, o) : `${i.workspaceName} (${r("not listed")})` : r("No workspace selected"), u = e.popover === "pick-workspace" && e.pickScope === n;
	return /* @__PURE__ */ (0, S.jsx)(mo, {
		label: r("Workspace"),
		children: /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "anchor picker-anchor",
			children: [/* @__PURE__ */ (0, S.jsxs)(T, {
				className: "field picker-trigger",
				act: "pick-workspace-toggle",
				scope: n,
				popup: "menu",
				"aria-label": `${r("Workspace")}: ${l}`,
				"aria-haspopup": "menu",
				"aria-expanded": u,
				disabled: !a,
				children: [/* @__PURE__ */ (0, S.jsx)("span", {
					className: "grow scope-value",
					children: l
				}), /* @__PURE__ */ (0, S.jsx)(vo, { kind: "chevron" })]
			}), u && /* @__PURE__ */ (0, S.jsxs)(ve, {
				className: "picker-popover",
				label: r("Workspace"),
				children: [
					/* @__PURE__ */ (0, S.jsx)(yo, {
						act: "pick-workspace",
						scope: n,
						value: "",
						selected: !c,
						children: r("Project only (no workspace)")
					}),
					o.map((e) => /* @__PURE__ */ (0, S.jsxs)(yo, {
						act: "pick-workspace",
						scope: n,
						value: et(i.hostId, i.projectId, e.id),
						selected: i.kind === "workspace" && i.workspaceId === e.id,
						children: [
							r(e.kind === "folder" ? "Folder" : "Worktree"),
							": ",
							Xt(e, o)
						]
					}, e.id)),
					i.kind === "workspace" && !s && /* @__PURE__ */ (0, S.jsxs)(yo, {
						act: "pick-workspace",
						scope: n,
						value: c,
						selected: !0,
						children: [
							i.workspaceName,
							" (",
							r("not listed"),
							")"
						]
					})
				]
			})]
		})
	});
}
function So({ state: e, form: t, scope: n, t: r }) {
	let i = t.deadline;
	if (i.kind === "day") return /* @__PURE__ */ (0, S.jsx)(mo, {
		label: r("Due time"),
		children: /* @__PURE__ */ (0, S.jsx)(ho, {
			type: "date",
			className: "date",
			"data-input": "due",
			"data-scope": n,
			"aria-label": r("Due time"),
			value: i.day
		})
	});
	let a = i.kind === "instant" ? Oe(i.at) : i.kind === "time" ? i.local : "", o = ke(a), s = !!a && !o.length, c = a ? o.length > 1 ? r("This clock time occurs twice. Choose an offset.") : s ? r("This time does not exist in {zone}. Choose another time.", { zone: Intl.DateTimeFormat().resolvedOptions().timeZone }) : "" : "";
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [
		/* @__PURE__ */ (0, S.jsx)(mo, {
			label: r("Due time"),
			children: /* @__PURE__ */ (0, S.jsx)(ho, {
				type: "datetime-local",
				"data-input": "deadline-local",
				"data-scope": n,
				"aria-label": r("Due time"),
				"aria-invalid": s,
				"aria-describedby": c ? `deadline-hint-${n}` : void 0,
				value: a
			})
		}),
		o.length > 1 && /* @__PURE__ */ (0, S.jsx)(Tn, {
			state: e,
			scope: n,
			field: "deadline-offset",
			label: r("UTC offset"),
			value: i.kind === "instant" ? String(o.find((e) => Math.floor(e / 6e4) === Math.floor(i.at / 6e4)) ?? "") : "",
			options: [{
				value: "",
				label: r("Choose offset…")
			}, ...o.map((e) => ({
				value: String(e),
				label: F(e)
			}))]
		}),
		c && /* @__PURE__ */ (0, S.jsx)("span", {
			className: "hint",
			id: `deadline-hint-${n}`,
			role: "status",
			children: c
		})
	] });
}
function Co({ state: e, form: t, scope: n, t: r }) {
	let i = t.deadline;
	if (i.kind !== "instant" && i.kind !== "time") return null;
	let a = t.remindBeforeMinutes, o = a === void 0 ? "" : i.kind === "instant" ? r("Remind at {time}", { time: ((e) => `${Oe(e).replace("T", " ")} · ${F(e)}`)(Fe(i.at, a)) }) : r("Choose a valid deadline to preview the reminder.");
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsx)(Tn, {
		state: e,
		scope: n,
		field: "remind-before",
		label: r("Reminder"),
		name: r("Reminder timing"),
		describedBy: `remind-at-${n}`,
		value: String(a ?? ""),
		options: [{
			value: "",
			label: r("No reminder")
		}, ...Ne.map((e) => ({
			value: String(e),
			disabled: i.kind === "instant" && !P(Fe(i.at, e)),
			label: e === 0 ? r("At deadline") : e === 60 ? r("1 hour before") : e === 1440 ? r("24 hours before") : r("{count} minutes before", { count: e })
		}))]
	}), /* @__PURE__ */ (0, S.jsx)("span", {
		className: "hint",
		id: `remind-at-${n}`,
		role: "status",
		children: o
	})] });
}
function wo({ state: e, t }) {
	let n = ee(), r = e.quick, i = r.form.binding, a = i && $e(i.hostId, i.projectId);
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [
		/* @__PURE__ */ (0, S.jsx)(mo, {
			label: t("Quick entry text"),
			children: /* @__PURE__ */ (0, S.jsx)(go, {
				rows: 2,
				"data-input": "quick-source",
				"data-scope": "add",
				value: r.source,
				placeholder: t("Fix login tomorrow 18:00 #bug !high"),
				"aria-describedby": "quick-entry-help"
			})
		}),
		/* @__PURE__ */ (0, S.jsx)("span", {
			className: "hint",
			id: "quick-entry-help",
			children: t("Put markers at the end of one line, separated by spaces. Editing this text rebuilds the preview.")
		}),
		/* @__PURE__ */ (0, S.jsxs)("div", {
			role: "status",
			className: "hint",
			children: [
				r.unrecognized.length > 0 && /* @__PURE__ */ (0, S.jsx)("div", { children: t("Kept in text: {tokens}", { tokens: r.unrecognized.join(" · ") }) }),
				po(r, Date.now()) && /* @__PURE__ */ (0, S.jsx)("div", { children: t("This deadline is in the past.") }),
				!H(r, e) && /* @__PURE__ */ (0, S.jsx)("div", { children: t("The selected list or target is no longer available. Choose another.") })
			]
		}),
		r.references.map((e, i) => {
			if (e.resolved) return null;
			let o = e.choices[0].kind === "workspace" && r.references.some((t) => t !== e && !t.resolved);
			return /* @__PURE__ */ (0, S.jsx)(mo, {
				label: e.token,
				children: /* @__PURE__ */ (0, S.jsxs)("select", {
					className: "field",
					"data-quick-reference": i,
					value: "",
					disabled: o,
					onChange: (e) => n?.action("quick-choice", e.currentTarget),
					children: [
						/* @__PURE__ */ (0, S.jsx)("option", {
							value: "",
							disabled: !0,
							children: t(o ? "Resolve the list or project first" : e.choices.length > 1 ? "Multiple matches. Choose one…" : "Choose a match…")
						}),
						/* @__PURE__ */ (0, S.jsx)("option", {
							value: "keep",
							children: t("Keep as text")
						}),
						e.choices.map((e, n) => /* @__PURE__ */ (0, S.jsx)("option", {
							value: n,
							disabled: e.kind === "workspace" && (a ? e.parent !== a : !!r.form.project || r.form.custom),
							children: e.kind === "list" ? t("List: {name}", { name: e.label }) : e.kind === "label" ? t("Project label: {name}", { name: e.label }) : e.label
						}, n))
					]
				})
			}, i);
		}),
		/* @__PURE__ */ (0, S.jsx)(mo, {
			label: t("List"),
			children: /* @__PURE__ */ (0, S.jsxs)("select", {
				className: "field",
				value: r.list,
				onChange: (e) => n?.action("quick-list", e.currentTarget),
				children: [!e.prefs.lists.some((e) => e.id === r.list) && /* @__PURE__ */ (0, S.jsx)("option", {
					value: r.list,
					disabled: !0,
					children: t("Choose a list…")
				}), e.prefs.lists.map((e) => /* @__PURE__ */ (0, S.jsx)("option", {
					value: e.id,
					children: e.title
				}, e.id))]
			})
		})
	] });
}
function To({ state: e, form: t, scope: n }) {
	let r = N(e.prefs.language), [i, ...a] = t.text.split("\n"), o = e.savingForms.includes(n), s = n === "add" ? e.quick : void 0, c = s && (s.references.some((e) => !e.resolved) || !H(s, e));
	return /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "form",
		"data-scope": n,
		children: [/* @__PURE__ */ (0, S.jsxs)("div", {
			className: "dialog-content",
			inert: !!s && o,
			children: [
				n === "add" && /* @__PURE__ */ (0, S.jsx)("div", { children: /* @__PURE__ */ (0, S.jsx)(_o, {
					className: "ghost",
					act: "quick-toggle",
					disabled: o,
					children: r(s ? "Structured form" : "Quick entry")
				}) }),
				s && /* @__PURE__ */ (0, S.jsx)(wo, {
					state: e,
					t: r
				}),
				/* @__PURE__ */ (0, S.jsxs)(x.Fragment, { children: [
					/* @__PURE__ */ (0, S.jsx)(mo, {
						label: r("Task title (required)"),
						children: /* @__PURE__ */ (0, S.jsx)(ho, {
							"data-input": "task-title",
							"data-scope": n,
							"aria-label": r("Task title"),
							"aria-invalid": !i.trim(),
							placeholder: r("A short task title"),
							required: !0,
							value: i
						})
					}),
					/* @__PURE__ */ (0, S.jsx)(mo, {
						label: r("Task content"),
						children: /* @__PURE__ */ (0, S.jsx)(go, {
							rows: 3,
							"data-input": "text",
							"data-scope": n,
							"aria-label": r("Task content"),
							placeholder: r("Details or a checklist. Type / for formatting."),
							value: a.join("\n")
						})
					}),
					/* @__PURE__ */ (0, S.jsx)(mo, {
						label: r("Acceptance criteria (optional)"),
						children: /* @__PURE__ */ (0, S.jsx)(go, {
							rows: 2,
							"data-input": "acceptance",
							"data-scope": n,
							"aria-label": r("Acceptance criteria (optional)"),
							placeholder: r("What must be true when this task is finished?"),
							value: t.acceptance ?? ""
						})
					}),
					/* @__PURE__ */ (0, S.jsxs)("div", {
						className: "form-row",
						children: [
							/* @__PURE__ */ (0, S.jsx)(mo, {
								label: r("Project"),
								children: /* @__PURE__ */ (0, S.jsx)(bo, {
									state: e,
									form: t,
									scope: n,
									t: r
								})
							}),
							/* @__PURE__ */ (0, S.jsx)(xo, {
								state: e,
								form: t,
								scope: n,
								t: r
							}),
							t.custom && /* @__PURE__ */ (0, S.jsx)(mo, {
								label: r("Project name"),
								children: /* @__PURE__ */ (0, S.jsx)(ho, {
									"data-input": "customProject",
									"data-scope": n,
									placeholder: r("New project name, e.g. website"),
									maxLength: 60,
									"aria-label": r("Project name"),
									value: t.customProject
								})
							})
						]
					}),
					(e.coverage.projects !== "listed" || e.coverage.workspaces !== "listed") && /* @__PURE__ */ (0, S.jsxs)("div", {
						className: "hint directory-hint",
						children: [
							r("The directory may be incomplete. You can still save a to-do."),
							" ",
							/* @__PURE__ */ (0, S.jsx)(T, {
								className: "text-button",
								act: "refresh-directory",
								children: r("Refresh")
							})
						]
					}),
					/* @__PURE__ */ (0, S.jsx)("div", {
						className: "form-row",
						children: /* @__PURE__ */ (0, S.jsx)(So, {
							state: e,
							form: t,
							scope: n,
							t: r
						})
					}),
					/* @__PURE__ */ (0, S.jsx)(Co, {
						state: e,
						form: t,
						scope: n,
						t: r
					}),
					/* @__PURE__ */ (0, S.jsxs)("div", {
						className: "form-row",
						children: [/* @__PURE__ */ (0, S.jsx)(Tn, {
							state: e,
							scope: n,
							field: "priority",
							label: r("Priority"),
							value: t.priority,
							options: ["none", ...Ue.filter((e) => e !== "none")].map((e) => ({
								value: e,
								label: r(qe[e])
							}))
						}), /* @__PURE__ */ (0, S.jsx)(mo, {
							label: r("Tags"),
							children: /* @__PURE__ */ (0, S.jsx)(ho, {
								"data-input": "tags",
								"data-scope": n,
								"aria-label": r("Tags"),
								placeholder: r("Tags, e.g. bug, idea"),
								autoComplete: "off",
								spellCheck: !1,
								value: t.tags
							})
						})]
					})
				] }, s?.source)
			]
		}), /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "form-actions",
			children: [/* @__PURE__ */ (0, S.jsx)(_o, {
				className: "ghost",
				act: "form-cancel",
				scope: n,
				disabled: o,
				children: r("Cancel")
			}), /* @__PURE__ */ (0, S.jsx)(_o, {
				className: "primary",
				act: "form-submit",
				scope: n,
				disabled: o || !i.trim() || !Me(t.deadline) || c,
				children: r(o ? "Saving…" : s ? "Create to-do" : n === "add" ? "Add" : "Save")
			})]
		})]
	});
}
function Eo({ state: e, action: t, kinds: n }) {
	let r = N(e.prefs.language), { preview: i, result: a, form: o, busy: s } = t, c = a?.receipt, l = Zt(e.projects, o.binding), u = o.binding?.kind === "workspace" ? o.binding.workspaceId : "", d = o.binding ? $e(o.binding.hostId, o.binding.projectId) : "", f = !!o.binding && (!l || !!u && !l.workspaces.some((e) => e.id === u));
	return /* @__PURE__ */ (0, S.jsxs)("div", {
		className: "section launch-form",
		children: [/* @__PURE__ */ (0, S.jsxs)("div", {
			className: "dialog-content",
			children: [
				!i && !a && /* @__PURE__ */ (0, S.jsxs)("div", {
					className: "launch-fields",
					children: [
						/* @__PURE__ */ (0, S.jsx)(Tn, {
							state: e,
							field: "launch-project",
							label: r("Project"),
							name: r("Launch Project"),
							disabled: s,
							value: d,
							options: [
								...f && !l ? [{
									value: d,
									label: r("Not listed — reselect Project")
								}] : [],
								{
									value: "",
									label: r("Choose Project…")
								},
								...e.projects.map((t) => ({
									value: $e(t.hostId, t.id),
									label: `${Yt(t, e.projects.filter((e) => e.hostId === t.hostId))} · ${t.hostId}`
								}))
							]
						}),
						/* @__PURE__ */ (0, S.jsx)(Tn, {
							state: e,
							field: "launch-workspace",
							label: r("Worktree"),
							name: r("Launch Worktree"),
							disabled: s,
							value: f && u ? "missing" : u && l ? et(l.hostId, l.id, u) : "",
							options: [
								...f && u ? [{
									value: "missing",
									label: r("Not listed — reselect Worktree")
								}] : [],
								{
									value: "",
									label: r("Choose Worktree…")
								},
								...l ? l.workspaces.filter((e) => e.kind === "worktree").map((e) => ({
									value: et(l.hostId, l.id, e.id),
									label: Xt(e, l.workspaces)
								})) : []
							]
						}),
						/* @__PURE__ */ (0, S.jsx)(Tn, {
							state: e,
							field: "launch-agent",
							label: r("Agent"),
							name: r("Launch Agent"),
							disabled: s,
							value: t.agent,
							options: n.some((e) => e.value === t.agent) ? n : [{
								value: t.agent,
								label: t.agent
							}, ...n]
						})
					]
				}),
				i && /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [
					/* @__PURE__ */ (0, S.jsx)("dl", {
						className: "launch-summary",
						tabIndex: -1,
						"aria-label": r("Review launch"),
						children: [
							["Agent", i.agent],
							["Worktree", `${i.target.binding.projectName} › ${i.target.binding.workspaceName}`],
							["Host", i.target.binding.hostId],
							["Working directory", i.target.path]
						].map(([e, t]) => /* @__PURE__ */ (0, S.jsxs)("div", { children: [/* @__PURE__ */ (0, S.jsx)("dt", { children: r(e) }), /* @__PURE__ */ (0, S.jsx)("dd", { children: t })] }, e))
					}),
					/* @__PURE__ */ (0, S.jsx)("p", {
						className: "launch-context",
						children: r("Review the actual prompt below. Session form follows Orca settings.")
					}),
					/* @__PURE__ */ (0, S.jsxs)("details", {
						className: "launch-details",
						children: [/* @__PURE__ */ (0, S.jsx)("summary", { children: r("Task content") }), /* @__PURE__ */ (0, S.jsx)("pre", {
							className: "launch-prompt",
							children: i.text
						})]
					}),
					/* @__PURE__ */ (0, S.jsxs)("details", {
						className: "launch-details",
						open: !0,
						children: [/* @__PURE__ */ (0, S.jsx)("summary", { children: r("Actual prompt") }), /* @__PURE__ */ (0, S.jsx)("pre", {
							className: "launch-prompt actual-prompt",
							children: i.prompt
						})]
					})
				] }),
				a && /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [
					/* @__PURE__ */ (0, S.jsx)("div", {
						role: "status",
						tabIndex: -1,
						children: a.message
					}),
					a.operationId && /* @__PURE__ */ (0, S.jsxs)("div", { children: [
						r("Orca operation"),
						": ",
						a.operationId
					] }),
					c && /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [
						/* @__PURE__ */ (0, S.jsx)("div", { children: c.outcome.kind === "structured" ? `${r("Chat session")}: ${c.outcome.sessionId}` : `${r("Terminal handle")}: ${c.outcome.handle}` }),
						/* @__PURE__ */ (0, S.jsxs)("div", { children: [
							r("Prompt"),
							": ",
							c.promptOutcome
						] }),
						/* @__PURE__ */ (0, S.jsx)("div", { children: c.detail })
					] }),
					a.state === "unknown" && a.canRecover && /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [/* @__PURE__ */ (0, S.jsx)("p", { children: r("Recover the original launch using Orca's recorded operation ID and original prompt.") }), /* @__PURE__ */ (0, S.jsx)(_o, {
						act: "launch-recover",
						task: t.id,
						disabled: s,
						children: r("Recover original launch")
					})] }),
					/* @__PURE__ */ (0, S.jsx)(T, {
						className: "text-button",
						act: "launch-location",
						task: t.id,
						children: r("Open launch workspace")
					})
				] }),
				t.error && /* @__PURE__ */ (0, S.jsxs)("div", {
					role: "alert",
					tabIndex: -1,
					children: [t.error, (i || a) && ` ${r("Check this operation before starting another conversation.")}`]
				})
			]
		}), /* @__PURE__ */ (0, S.jsxs)("div", {
			className: "form-actions",
			children: [
				!s && !i && !a && /* @__PURE__ */ (0, S.jsx)(_o, {
					className: "ghost",
					act: "edit",
					task: t.id,
					children: r("Edit binding")
				}),
				/* @__PURE__ */ (0, S.jsx)(_o, {
					className: "ghost",
					act: "row-close",
					disabled: s,
					children: r(a ? "Close" : "Cancel")
				}),
				a ? a.state === "unknown" && /* @__PURE__ */ (0, S.jsx)(_o, {
					act: "launch-confirm",
					task: t.id,
					disabled: s,
					children: r("Check recorded outcome")
				}) : i ? /* @__PURE__ */ (0, S.jsx)(_o, {
					className: "primary",
					act: "launch-confirm",
					task: t.id,
					disabled: s,
					children: r(s ? "Starting…" : t.error ? "Check this operation" : "Start new session")
				}) : /* @__PURE__ */ (0, S.jsx)(_o, {
					className: "primary",
					act: "launch-preview",
					task: t.id,
					disabled: s || o.binding?.kind !== "workspace" || f,
					children: r(s ? "Verifying…" : "Review launch")
				})
			]
		})]
	});
}
function Do(e) {
	let t = e.row, n = t?.kind === "edit" ? t : void 0, r = e.adding ? "add" : n ? "edit" : void 0, i = !r && t?.kind === "launch" ? t : void 0;
	return !r && !i ? null : {
		scope: r,
		form: r === "add" ? e.quick?.form ?? e.draft : n?.form,
		launch: i,
		key: r === "add" ? "add" : `${r ?? "launch"}:${t?.id ?? ""}`,
		title: r === "add" ? "New to-do" : r === "edit" ? "Edit to-do" : "New Agent conversation",
		busy: r ? e.savingForms.includes(r) : !!i?.busy
	};
}
function Oo({ state: e, kinds: t, notice: n }) {
	let r = Do(e), i = N(e.prefs.language);
	return /* @__PURE__ */ (0, S.jsxs)(S.Fragment, { children: [
		/* @__PURE__ */ (0, S.jsxs)("div", {
			className: "dialog-header",
			children: [/* @__PURE__ */ (0, S.jsx)(to, {
				asChild: !0,
				children: /* @__PURE__ */ (0, S.jsx)("h2", {
					id: "task-dialog-title",
					children: i(r.title)
				})
			}), /* @__PURE__ */ (0, S.jsx)(_o, {
				className: "icon-button",
				act: "dialog-close",
				scope: r.scope,
				disabled: r.busy,
				"aria-label": i("Close"),
				children: /* @__PURE__ */ (0, S.jsx)(vo, { kind: "close" })
			})]
		}),
		r.scope && r.form ? /* @__PURE__ */ (0, S.jsx)(To, {
			state: e,
			form: r.form,
			scope: r.scope
		}) : r.launch ? /* @__PURE__ */ (0, S.jsx)(Eo, {
			state: e,
			action: r.launch,
			kinds: t
		}) : null,
		/* @__PURE__ */ (0, S.jsx)("div", {
			className: "dialog-notices",
			children: n
		})
	] });
}
function ko({ state: e, kinds: t, onDismiss: n, onClose: r, notice: i, container: a }) {
	let o = Do(e), s = (0, x.useRef)(null), c = (0, x.useCallback)((e) => {
		s.current = e, e && !e.open && e.showModal();
	}, []);
	return o ? /* @__PURE__ */ (0, S.jsx)(Wa, {
		open: !0,
		modal: !0,
		children: /* @__PURE__ */ (0, S.jsx)(Ja, {
			container: a,
			children: /* @__PURE__ */ (0, S.jsx)(Xa, {
				asChild: !0,
				"aria-describedby": void 0,
				onOpenAutoFocus: (e) => {
					e.preventDefault(), s.current?.querySelector("input, textarea, .picker-trigger:not(:disabled)")?.focus({ preventScroll: !0 });
				},
				onCloseAutoFocus: (e) => {
					e.preventDefault(), r();
				},
				onEscapeKeyDown: (e) => {
					e.preventDefault(), !e.isComposing && !o.busy && n();
				},
				onInteractOutside: (e) => e.preventDefault(),
				children: /* @__PURE__ */ (0, S.jsx)("dialog", {
					ref: c,
					className: `task-dialog${o.scope ? " composer" : ""}`,
					"data-dialog-key": o.key,
					"data-dialog-kind": o.scope ?? "launch",
					"aria-labelledby": "task-dialog-title",
					onCancel: (e) => e.preventDefault(),
					children: /* @__PURE__ */ (0, S.jsx)(Oo, {
						state: e,
						kinds: t,
						notice: i
					})
				})
			})
		})
	}) : null;
}
// src/ui/panel-root.tsx
function Ao({ children: e }) {
	let t = ee();
	return /* @__PURE__ */ (0, S.jsx)("div", {
		style: { display: "contents" },
		onKeyDown: (e) => t?.key(e.nativeEvent),
		onPointerDownCapture: (e) => {
			e.target instanceof Element && t?.backdrop(e.target);
		},
		children: e
	});
}
function jo(e) {
	e && !e.open && e.showModal();
}
function Mo({ state: e }) {
	let t = ee(), n = e.rescuePreview;
	if (!n) return null;
	let r = N(e.prefs.language);
	return /* @__PURE__ */ (0, S.jsxs)("dialog", {
		ref: jo,
		className: "task-dialog",
		"aria-labelledby": "rescue-title",
		"aria-describedby": "rescue-rules rescue-empty",
		onCancel: (e) => {
			e.preventDefault();
			let n = e.currentTarget.querySelector("[data-act=\"rescue-cancel\"]");
			n && t?.action("rescue-cancel", n);
		},
		children: [
			/* @__PURE__ */ (0, S.jsx)("div", {
				className: "dialog-header",
				children: /* @__PURE__ */ (0, S.jsx)("h2", {
					id: "rescue-title",
					children: r("Restore rescue backup")
				})
			}),
			/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "dialog-content",
				children: [
					/* @__PURE__ */ (0, S.jsx)("p", {
						id: "rescue-rules",
						children: r("The rescue file contains full prompts and paths. Restore requires an empty ledger and has no in-app undo.")
					}),
					/* @__PURE__ */ (0, S.jsx)("p", {
						id: "rescue-empty",
						children: r("An empty ledger has no task records, activity, launch history or custom preferences. Default preferences are allowed.")
					}),
					/* @__PURE__ */ (0, S.jsx)("p", { children: r("{todos} task records · {prefs} preference fields · {activity} activity records · {launches} launch records", {
						todos: n.todos,
						prefs: n.prefs,
						activity: n.activity,
						launches: n.launches
					}) }),
					/* @__PURE__ */ (0, S.jsx)("p", { children: r("{count} history records refer to duplicate IDs. They remain associated with their old ID group.", { count: n.unresolved }) }),
					/* @__PURE__ */ (0, S.jsx)("ul", {
						"aria-label": r("Duplicate legacy IDs"),
						children: n.groups.map((e) => /* @__PURE__ */ (0, S.jsx)("li", { children: r("{id} · {count} occurrences", {
							id: e.id,
							count: e.count
						}) }, e.id))
					}),
					!n.canRestore && /* @__PURE__ */ (0, S.jsx)("p", {
						role: "alert",
						children: r("A rescue backup requires an empty ledger. Nothing was restored.")
					})
				]
			}),
			/* @__PURE__ */ (0, S.jsxs)("div", {
				className: "form-actions",
				children: [/* @__PURE__ */ (0, S.jsx)(T, {
					className: "button ghost",
					act: "rescue-cancel",
					children: r(n.canRestore ? "Cancel" : "Close")
				}), n.canRestore && /* @__PURE__ */ (0, S.jsx)(T, {
					className: "button primary",
					act: "rescue-confirm",
					children: r("Restore backup")
				})]
			})
		]
	});
}
function No({ host: e, state: t, events: n, kinds: r, dismiss: i, closed: a, importFile: o }) {
	let s = N(t.prefs.language), c = Date.now(), l = Do(t);
	(0, x.useLayoutEffect)(() => {
		let r = [];
		document.documentElement.lang = xe(t.prefs.language, navigator.language);
		for (let t of e.querySelectorAll("textarea.textarea")) t.style.height = "auto", t.style.height = `${t.scrollHeight + 2}px`;
		for (let t of e.querySelectorAll(".center-popover")) {
			r.push(n.protect("center", t)), typeof t.showPopover == "function" && !t.matches(":popover-open") && t.showPopover();
			let i = e.querySelector(`[aria-controls="${t.id}"]`);
			if (!i) continue;
			r.push(n.protect("center", i));
			let a = i.getBoundingClientRect(), o = innerHeight - a.bottom - 8, s = a.top - 8, c = o < 180 && s > o;
			Object.assign(t.style, {
				left: `${Math.max(8, Math.min(a.left, innerWidth - t.offsetWidth - 8))}px`,
				maxHeight: `${Math.max(80, c ? s : o)}px`
			}), t.style.top = `${c ? Math.max(8, a.top - t.offsetHeight - 4) : a.bottom + 4}px`;
		}
		return () => {
			for (let e of r) e();
		};
	});
	let u = /* @__PURE__ */ (0, S.jsx)("div", {
		id: "toast",
		children: /* @__PURE__ */ (0, S.jsx)(gr, { state: t })
	});
	return /* @__PURE__ */ (0, S.jsx)(w, {
		value: n,
		children: /* @__PURE__ */ (0, S.jsxs)(Ao, { children: [
			/* @__PURE__ */ (0, S.jsxs)("div", {
				id: "app",
				children: [
					/* @__PURE__ */ (0, S.jsx)("div", {
						id: "header",
						children: /* @__PURE__ */ (0, S.jsx)(vr, {
							state: t,
							now: c
						})
					}),
					/* @__PURE__ */ (0, S.jsx)("div", { id: "composer" }),
					/* @__PURE__ */ (0, S.jsx)("div", {
						className: "toolbar",
						id: "toolbar",
						hidden: !Lt(t.screen) || !t.searching,
						children: /* @__PURE__ */ (0, S.jsxs)("label", {
							className: "search",
							children: [
								/* @__PURE__ */ (0, S.jsx)(M, { name: "search" }),
								/* @__PURE__ */ (0, S.jsx)("input", {
									id: "search",
									type: "search",
									placeholder: s("Search to-dos"),
									"aria-label": s("Search to-dos"),
									"data-input": "search",
									autoComplete: "off",
									spellCheck: !1,
									value: t.search,
									onChange: (e) => n.input(e.currentTarget)
								}),
								/* @__PURE__ */ (0, S.jsx)("button", {
									id: "search-clear",
									type: "button",
									"data-act": "search-clear",
									"aria-label": s("Clear search"),
									hidden: !t.search,
									onClick: (e) => n.action("search-clear", e.currentTarget),
									children: /* @__PURE__ */ (0, S.jsx)(M, { name: "close" })
								})
							]
						})
					}),
					/* @__PURE__ */ (0, S.jsx)("div", {
						id: "summary",
						children: /* @__PURE__ */ (0, S.jsx)(jr, {
							state: t,
							now: c
						})
					}),
					/* @__PURE__ */ (0, S.jsxs)("div", {
						id: "list",
						children: [/* @__PURE__ */ (0, S.jsx)(fr, { state: t }), It(t) ? /* @__PURE__ */ (0, S.jsx)(dr, {
							state: t,
							now: c
						}) : null]
					})
				]
			}),
			!l && u,
			/* @__PURE__ */ (0, S.jsx)(ko, {
				container: e,
				state: t,
				kinds: r,
				onDismiss: i,
				onClose: a,
				notice: u
			}),
			/* @__PURE__ */ (0, S.jsx)(Mo, { state: t }),
			/* @__PURE__ */ (0, S.jsx)("input", {
				id: "import-file",
				type: "file",
				accept: ".json,.md,.markdown,.txt,application/json,text/markdown,text/plain",
				hidden: !0,
				onChange: (e) => {
					let t = e.currentTarget.files?.[0];
					e.currentTarget.value = "", t && o(t);
				}
			})
		] })
	});
}
function Po(e) {
	let t = (0, b.createRoot)(e);
	return {
		render: (n) => (0, y.flushSync)(() => t.render(/* @__PURE__ */ (0, S.jsx)(No, {
			...n,
			host: e
		}))),
		dispose: () => t.unmount()
	};
}
// src/ui/panel-session.ts
function Fo(e, t) {
	let n = !1, r = 0, i = 0, a = /* @__PURE__ */ new Map(), o;
	function s(t) {
		return t === "add" ? e.quick?.form ?? e.draft : t === "edit" && e.row?.kind === "edit" ? e.row.form : null;
	}
	function c(r, o) {
		if (n) return;
		let c = s(r);
		if (c) {
			if (r === "add") {
				if (e.quick) {
					a.has("add") || (e.quick.form = {
						...c,
						...o
					});
					return;
				}
				i++, e.draft = {
					...c,
					...o
				}, t();
			} else e.row?.kind === "edit" && (e.row = {
				...e.row,
				form: {
					...c,
					...o
				}
			});
		}
	}
	function l(t) {
		return n || t !== "add" && t !== "edit" || a.has(t) ? !1 : (r++, t === "add" ? (e.adding = !1, e.quick = void 0) : e.row?.kind === "edit" && (e.row = null), !0);
	}
	function u() {
		return n || e.row?.kind === "edit" || e.row?.kind === "launch" ? !1 : (e.adding || (r++, e.screen === "review" && (e.screen = "tasks"), e.screen === "calendar" && !e.calendar.undated && !e.draft.text.trim() && e.draft.deadline.kind === "none" && c("add", { deadline: {
			kind: "day",
			day: e.calendar.day
		} }), e.adding = !0, e.row = null, e.popover = null), !0);
	}
	function d(t, i = "task") {
		return n || e.adding || t.archivedAt !== void 0 && i !== "repair-target" || e.row?.kind === "edit" || e.row?.kind === "launch" && e.row.busy ? !1 : (r++, e.row = {
			kind: "edit",
			id: t.id,
			before: t,
			form: Nt(t)
		}, e.popover = null, !0);
	}
	return {
		form: s,
		change: c,
		close: l,
		openAdd: u,
		openEdit: d,
		toggleQuick(t) {
			return n || !e.adding || a.has("add") ? !1 : (e.quick = e.quick ? void 0 : V("", t, e), e.popover = null, !0);
		},
		quickSource(t) {
			n || !e.quick || a.has("add") || t === e.quick.source || (e.quick = V(t, e.quick.now, e), e.popover = null);
		},
		quickList(t) {
			!n && e.quick && !a.has("add") && e.prefs.lists.some((e) => e.id === t) && (e.quick.list = t);
		},
		quickChoice(t, r) {
			let i = e.quick, o = i?.references[t];
			if (n || !i || !o || o.resolved || !r || a.has("add")) return;
			let s = o.choices[Number(r)];
			if (r === "keep") {
				let [e, ...t] = i.form.text.split("\n");
				i.form = {
					...i.form,
					text: [[e, o.token].filter(Boolean).join(" "), ...t].join("\n")
				}, i.unrecognized.push(o.token);
			} else if (!s) return;
			else if (s.kind === "list") {
				if (!e.prefs.lists.some((e) => e.id === s.key)) return;
				i.list = s.key;
			} else if (s.kind === "workspace") {
				let t = i.form.binding;
				if (i.references.some((e) => !e.resolved && e !== o) || (t ? $e(t.hostId, t.projectId) !== s.parent : i.form.project || i.form.custom)) return;
				let n = tn($t(i.form, e.projects, s.parent), e.projects, s.key);
				if (n.binding?.kind !== "workspace" || et(n.binding.hostId, n.binding.projectId, n.binding.workspaceId) !== s.key) return;
				i.form = n;
			} else {
				let t = $t(i.form, e.projects, s.key);
				if (s.kind === "project" && (!t.binding || $e(t.binding.hostId, t.binding.projectId) !== s.key)) return;
				i.form = t;
			}
			o.resolved = !0;
		},
		beginSave(o) {
			if (n || o !== "add" && o !== "edit" || a.has(o)) return;
			let c = o === "add" ? e.quick : void 0;
			if (o === "add" && !e.adding || c && (c.references.some((e) => !e.resolved) || !H(c, e))) return;
			let u = s(o);
			if (!u) return;
			let d = r, f = JSON.stringify(u), p = {};
			return a.set(o, p), e.savingForms = [...a.keys()], {
				value: u,
				finish(u) {
					a.get(o) === p && (a.delete(o), n || (e.savingForms = [...a.keys()], u && d === r && f === JSON.stringify(s(o)) && (o === "add" && !c && (e.draft = { ...jt }, i++, t()), l(o))));
				}
			};
		},
		draftVersion: () => i,
		restoreDraft(t, r) {
			return n || i !== t ? !1 : (e.draft = r, !0);
		},
		startRename() {
			if (n) return;
			let t = Dt(e.prefs);
			o = {
				id: t.id,
				before: t.title,
				value: t.title
			}, e.renaming = !0, e.popover = null;
		},
		renameValue(e) {
			o && (o.value = e);
		},
		finishRename(t) {
			let n = o;
			return o = void 0, e.renaming = !1, t ? n : void 0;
		},
		search(t) {
			e.searching = t, t || (e.search = ""), t && e.screen === "review" && (e.screen = "tasks"), e.popover = null;
		},
		screen(t) {
			e.screen = t, e.calendarOpen = t === "calendar", e.popover = null, e.confirmClear = !1;
		},
		calendarDay(t = Ee(Date.now()), n = !1) {
			e.calendar = {
				day: t,
				undated: n
			}, e.confirmClear = !1;
		},
		menu(t) {
			e.popover = e.popover === t ? null : t, e.row?.kind === "menu" && (e.row = null), e.activityOpen = !1, e.remindersOpen = !1;
		},
		center(t) {
			let n = t === "activity" ? !e.activityOpen : !e.remindersOpen;
			return e.activityOpen = t === "activity" && n, e.remindersOpen = t === "reminders" && n, e.popover = null, e.row?.kind === "menu" && (e.row = null), n;
		},
		stop() {
			n = !0;
		}
	};
}
// src/ui/panel-notices.ts
var Io = 4e3;
function Lo(e, t) {
	let n = !1, r, i = /* @__PURE__ */ new Map();
	function a() {
		n || (r !== void 0 && clearTimeout(r), r = void 0, e.toast = null, t());
	}
	function o(r) {
		if (n) return;
		let a = r ?? e.undoReceipts.at(-1)?.token;
		if (!a) return;
		let o = i.get(a);
		o !== void 0 && clearTimeout(o), i.delete(a), e.undoReceipts = e.undoReceipts.filter((e) => e.token !== a), e.toast?.undoToken === a && (e.toast = null), t();
	}
	function s(a, o, s, c) {
		if (n) return;
		clearTimeout(r);
		let l = s && !e.undoReceipts.some((e) => e.token === s.token), u = {
			tone: a,
			text: o,
			values: c,
			...s && (l || a !== "danger") ? { undoToken: s.token } : {}
		};
		e.toast = u, l && (e.undoReceipts = [...e.undoReceipts, {
			...s,
			tone: a,
			text: o,
			values: c,
			expiresAt: Date.now() + At
		}], i.set(s.token, setTimeout(() => {
			n || (i.delete(s.token), e.undoReceipts = e.undoReceipts.filter((e) => e.token !== s.token), e.toast === u && a !== "danger" && (e.toast = null), t());
		}, At))), r = a === "danger" ? void 0 : setTimeout(() => {
			n || e.toast !== u || (r = void 0, e.toast = null, t());
		}, s ? At : Io), t();
	}
	function c() {
		n = !0, r !== void 0 && clearTimeout(r);
		for (let e of i.values()) clearTimeout(e);
		i.clear(), r = void 0;
	}
	return {
		show: s,
		dismiss: a,
		dismissUndo: o,
		removeUndo: o,
		stop: c
	};
}
// src/ui/panel-draft.ts
var Ro = 400;
function zo(e, t, n) {
	let r, i, a = !1, o = !1;
	function s() {
		return Object.fromEntries(Object.entries(e()).filter(([, e]) => e !== void 0));
	}
	function c() {
		a || i === void 0 || (a = !0, (async () => {
			try {
				for (; i !== void 0;) {
					let e = i;
					i = void 0;
					try {
						await t(e);
					} catch (e) {
						n(e);
					}
				}
			} finally {
				a = !1, c();
			}
		})());
	}
	function l() {
		o || (clearTimeout(r), r = setTimeout(() => {
			r = void 0, i = s(), c();
		}, Ro));
	}
	function u() {
		o || (o = !0, r !== void 0 && (clearTimeout(r), r = void 0, i = s(), c()));
	}
	return {
		schedule: l,
		stop: u
	};
}
// src/ui/panel-file.ts
function Bo(e) {
	if (e.close(), !e.files) return e.notify("danger", "This Orca cannot save files from a plugin.");
	e.files.saveAs({
		suggestedName: e.suggestedName,
		mimeType: e.mimeType,
		data: e.data
	}).then((t) => {
		t.status === "saved" && e.notify("success", "Saved {name}.", { name: e.suggestedName });
	}).catch((t) => e.notify("danger", "Could not save: {error}", { error: e.formatError(t) }));
}
// src/ui/panel-clipboard.ts
async function Vo(e) {
	try {
		return await e.direct(), !0;
	} catch (t) {
		if (e.closed()) throw t;
		return e.fallback();
	}
}
// src/ui/drag.ts
function Ho(e, t) {
	let n = new AbortController(), r, i = () => e.querySelectorAll(".drop-before, .drop-after").forEach((e) => e.classList.remove("drop-before", "drop-after"));
	function a() {
		r?.card.classList.remove("dragging"), r = void 0, i(), document.body.classList.remove("is-dragging");
	}
	function o(e) {
		if (!r || !(e.target instanceof Element)) return;
		let n = e.target.closest(".row[data-id]"), i = n?.dataset.id;
		if (!n || !i || i === r.id) return;
		let a = new Map(t.visible().map((e) => [e.id, e])), o = a.get(r.id), s = a.get(i);
		if (!o || !s || o.done !== s.done) return;
		let c = n.getBoundingClientRect();
		return {
			card: n,
			id: i,
			edge: e.clientY - c.top < c.height / 2 ? "before" : "after"
		};
	}
	return e.addEventListener("dragstart", (e) => {
		if (!(e.target instanceof Element) || !e.dataTransfer) return;
		let n = e.target.closest("[data-drag]"), i = n?.closest(".row"), o = n?.dataset.drag;
		if (!i || !o || !t.visible().some((e) => e.id === o)) return;
		a();
		let s = {
			id: o,
			card: i
		};
		r = s;
		let c = i.getBoundingClientRect();
		e.dataTransfer.setData("text/plain", o), e.dataTransfer.effectAllowed = "move", e.dataTransfer.setDragImage(i, e.clientX - c.left, e.clientY - c.top), requestAnimationFrame(() => {
			r === s && (i.classList.add("dragging"), document.body.classList.add("is-dragging"));
		});
	}, { signal: n.signal }), e.addEventListener("dragover", (e) => {
		i();
		let t = o(e);
		t && e.dataTransfer && (e.preventDefault(), e.dataTransfer.dropEffect = "move", t.card.classList.add("drop-" + t.edge));
	}, { signal: n.signal }), e.addEventListener("drop", (e) => {
		let n = o(e), i = r?.id;
		a(), n && i && (e.preventDefault(), t.commit(vn(t.tasks(), t.visible(), i, n.id, n.edge)));
	}, { signal: n.signal }), e.addEventListener("dragend", a, { signal: n.signal }), () => {
		n.abort(), a();
	};
}
// src/ui/format-menu.ts
var Uo = {
	heading: {
		label: "Section title",
		icon: "tag"
	},
	bullet: {
		label: "Notes list",
		icon: "list"
	},
	number: {
		label: "Ordered steps",
		icon: "down"
	},
	todo: {
		label: "Task checklist",
		icon: "circleCheck"
	},
	quote: {
		label: "Quoted context",
		icon: "copy"
	},
	codeblock: {
		label: "Code excerpt",
		icon: "folder"
	},
	bold: {
		label: "Emphasize",
		icon: "flag"
	},
	italic: {
		label: "Side note",
		icon: "edit"
	},
	strike: {
		label: "Cross out",
		icon: "close"
	},
	code: {
		label: "Code token",
		icon: "branch"
	},
	link: {
		label: "Reference link",
		icon: "external"
	}
};
function Wo(e, t, n = "en") {
	let r = N(n);
	return e.length ? e.map((e, n) => {
		let i = Uo[e.id], a = (e.before + (e.sample ?? "") + (e.after ?? "")).trimEnd();
		return `<button type="button" class="menu-item slash-item" data-slash="${n}" role="option" aria-selected="${n === t}">${ge(i.icon, "glyph")}<span class="grow">${D(r(i.label))}</span><code class="slash-hint" aria-hidden="true">${D(a)}</code></button>`;
	}).join("") : `<div class="slash-empty">${D(r("No matching formats"))}</div>`;
}
// src/ui/text-commands.ts
function Go(e, t, n) {
	let r = new AbortController(), i;
	function a(e, n, r, i = r) {
		e.setRangeText(n, 0, e.value.length, "end"), e.setSelectionRange(r, i), t(e);
	}
	function o(e) {
		t(e), u(e);
	}
	function s() {
		i &&= (i.popup.remove(), i.field.removeAttribute("aria-controls"), i.field.removeAttribute("aria-activedescendant"), void 0);
	}
	function c() {
		if (!i) return;
		let { field: e, popup: t, commands: r, active: a } = i;
		t.innerHTML = Wo(r, a, n()), t.querySelectorAll("[data-slash]").forEach((e, t) => {
			e.id = `task-command-${t}`;
		});
		let o = t.querySelector("[aria-selected=\"true\"]");
		o ? (e.setAttribute("aria-activedescendant", o.id), o.scrollIntoView({ block: "nearest" })) : e.removeAttribute("aria-activedescendant");
	}
	function l(e) {
		if (!i || !Number.isInteger(e) || !i.commands[e]) return;
		let { field: t, commands: n } = i, r = t.selectionStart, o = t.selectionStart === t.selectionEnd ? A(t.value, r) : null, c = o && j(o.query).find((t) => t.id === n[e].id);
		if (!o || !c) return s();
		let l = me(t.value, o, r, c);
		s(), t.focus(), a(t, l.text, l.selectionStart, l.selectionEnd);
	}
	function u(e) {
		let t = e.selectionStart === e.selectionEnd ? A(e.value, e.selectionStart) : null, r = e.closest("dialog");
		if (!t || !r) return s();
		let a = j(t.query);
		if (!a.length && t.query.length > 2) return s();
		i?.field !== e && s();
		let o = i?.popup ?? document.createElement("div");
		o.className = "popover slash-popover", o.id = "task-text-commands", o.setAttribute("role", "listbox"), o.setAttribute("aria-label", N(n())("Text formats")), r.append(o);
		let l = e.getBoundingClientRect();
		Object.assign(o.style, {
			left: `${l.left}px`,
			width: `${l.width}px`,
			top: `${Math.min(l.bottom + 4, innerHeight - 104)}px`,
			maxHeight: `${Math.max(80, Math.min(250, innerHeight - l.bottom - 24))}px`
		}), i = {
			field: e,
			popup: o,
			query: t,
			commands: a,
			active: 0
		}, e.setAttribute("aria-controls", o.id), c();
	}
	function d(t) {
		let n = t.target;
		if (t.defaultPrevented || t.isComposing || !(n instanceof HTMLTextAreaElement) || n.dataset.input !== "text" || !e.contains(n)) return;
		if (i?.field === n) switch (t.key) {
			case "ArrowDown":
			case "ArrowUp": {
				t.preventDefault();
				let e = i.commands.length;
				e && (i.active = (i.active + (t.key === "ArrowDown" ? 1 : e - 1)) % e), c();
				return;
			}
			case "Enter":
			case "Tab":
				if (!i.commands.length) return;
				t.preventDefault(), l(i.active);
				return;
			case "Escape":
				t.preventDefault(), s();
				return;
			case "ArrowLeft":
			case "ArrowRight": s();
		}
		if (t.key !== "Enter" || t.shiftKey || t.altKey || t.ctrlKey || t.metaKey || n.selectionStart !== n.selectionEnd) return;
		let r = de(n.value, n.selectionStart, "Enter");
		r && (t.preventDefault(), a(n, r.text, r.selectionStart, r.selectionEnd));
	}
	return e.addEventListener("beforeinput", (t) => {
		let n = t.target;
		if (t.defaultPrevented || !t.cancelable || t.isComposing || t.inputType !== "insertText" || t.data !== "[" || !(n instanceof HTMLTextAreaElement) || n.dataset.input !== "text" || !e.contains(n) || n.selectionStart !== n.selectionEnd) return;
		let r = de(n.value, n.selectionStart, "[");
		r && (t.preventDefault(), a(n, r.text, r.selectionStart, r.selectionEnd), u(n));
	}, { signal: r.signal }), e.addEventListener("mousedown", (e) => {
		let t = e.target instanceof Element ? e.target.closest("[data-slash]") : null;
		t && i?.popup.contains(t) && (e.preventDefault(), l(Number(t.dataset.slash)));
	}, { signal: r.signal }), e.addEventListener("focusout", (e) => {
		e.target === i?.field && s();
	}, { signal: r.signal }), window.addEventListener("resize", s, { signal: r.signal }), {
		close: s,
		input: o,
		key: d,
		dispose: () => {
			s(), r.abort();
		},
		get field() {
			return i?.field;
		}
	};
}
// src/core/transfer.ts
function Ko(e) {
	let [t, ...n] = e.text.split("\n"), r = [], i = Je(e);
	i !== "none" && r.push({
		kind: "priority",
		value: i
	}), e.project && r.push({
		kind: "project",
		value: e.project.replace(/\s+/g, "-")
	}), r.push(...(e.tags ?? []).map((e) => ({
		kind: "tag",
		value: e
	}))), e.due && r.push({
		kind: "due",
		value: e.due
	});
	let a = n.join("\n").trim();
	return {
		checked: e.done,
		title: t.replace(/^#{1,6}\s+/, ""),
		body: a ? a.split("\n") : [],
		annotations: r
	};
}
function qo(e) {
	let t = {
		priority: "!",
		project: "@",
		tag: "#",
		due: "due:"
	}, n = [e.title, ...e.annotations.map((e) => t[e.kind] + e.value)], r = ["- [" + (e.checked ? "x" : " ") + "] " + n.join(" ")];
	for (let t of e.body) r.push(t ? "  " + t : "");
	return r;
}
function Jo(e, t) {
	let n = [{
		completed: !1,
		records: []
	}, {
		completed: !0,
		records: []
	}];
	for (let r of e) Ye(r) === t.id && r.archivedAt === void 0 && n[+!!r.done].records.push(Ko(r));
	let r = ["# " + t.title, ""];
	n.some((e) => e.records.length) || r.push("No to-dos.");
	for (let e of n) {
		e.completed && e.records.length && r.push("", "## Done", "");
		for (let t of e.records) r.push(...qo(t));
	}
	return r.join("\n") + "\n";
}
function Yo(e) {
	return `Record new TaskHarbor tasks by appending Markdown checklist lines to ${e}.
Create the parent directory if absent; preserve all existing entries.
Example: - [ ] Verify the package !high @release-tools #release due:tomorrow
Metadata is optional: !urgent/!high/!medium/!low, @project, #tag, due:YYYY-MM-DD, due:today or due:tomorrow.
TaskHarbor imports entries while Orca runs. Do not modify claimed batches or use this interface to edit, complete or delete existing tasks.`;
}
var Xo = 8192;
// src/ui/task-intent.ts
function Zo(e, t) {
	if (t.kind === "delete") return [{
		kind: "delete",
		id: e.id,
		expected: e
	}];
	let n = { ...e };
	switch (t.kind) {
		case "archive":
			n.archivedAt = t.at;
			break;
		case "restore":
			delete n.archivedAt;
			break;
		case "move":
			t.list === "default" ? delete n.list : n.list = t.list;
			break;
		case "check":
			if (!Number.isInteger(t.index) || t.index < 0 || e.archivedAt !== void 0) return [];
			n.text = le(e.text, t.index);
	}
	let r = kn(e, n);
	return r ? [r] : [];
}
// src/ui/preference-actions.ts
var Qo = (e, t) => e.toLowerCase() === t.toLowerCase();
function $o(e, t, n) {
	let { prefs: r } = e;
	switch (t) {
		case "tab": {
			let e = gt.find((e) => e === n);
			return e && { view: e };
		}
		case "sort": {
			let e = _t.find((e) => e === n);
			return e && { sort: e };
		}
		case "filter-due": {
			let e = vt.find((e) => e === n);
			return e && { due: e };
		}
		case "filter-priority": {
			let e = Ue.find((e) => e === n);
			return e && { hiddenPriorities: bn(r.hiddenPriorities, e) };
		}
		case "filter-project": return { hiddenProjects: bn(r.hiddenProjects, n) };
		case "filter-tag": {
			let e = r.tags.filter((e) => !Qo(e, n));
			return { tags: e.length === r.tags.length ? [...e, n] : e };
		}
		case "filter-tags-clear": return { tags: [] };
		case "tag": return { tags: r.tags.some((e) => Qo(e, n)) ? [] : [n] };
		case "filter-all":
		case "filter-none": {
			let r = t === "filter-none";
			return n === "projects" ? { hiddenProjects: r ? dn(e).projects : [] } : n === "priorities" ? { hiddenPriorities: r ? [...Ue] : [] } : void 0;
		}
	}
}
// src/ui/menu-focus.ts
function es(e, t, n) {
	if (e !== 0) return n === "Home" ? 0 : n === "End" ? e - 1 : t < 0 || t >= e ? n === "ArrowUp" ? e - 1 : 0 : (t + (n === "ArrowDown" ? 1 : e - 1)) % e;
}
// src/ui/panel-keyboard.ts
function ts(e, t) {
	let { state: n } = t;
	if (t.textCommands.key(e), e.defaultPrevented) return;
	let r = e.target, i = r.closest(".popover[role=\"menu\"]");
	if (e.key === "Tab" && n.popover?.startsWith("pick-") && (i?.matches(".picker-popover") || r.matches(".picker-trigger[aria-expanded=\"true\"]"))) {
		t.dismissMenus();
		return;
	}
	if (i && [
		"ArrowDown",
		"ArrowUp",
		"Home",
		"End"
	].includes(e.key)) {
		let t = [...i.querySelectorAll("button:not(:disabled)")], n = t.indexOf(r), a = es(t.length, n, e.key);
		e.preventDefault(), a !== void 0 && t[a].focus();
		return;
	}
	let a = r.dataset?.calendarDay;
	if (a && Te(a)) {
		let n = Jt(a, e.key);
		if (n) {
			e.preventDefault(), t.selectCalendarDay(n, !0);
			return;
		}
	}
	let o = r.closest("[data-drag]");
	if (o?.dataset.drag && (e.key === "ArrowUp" || e.key === "ArrowDown")) e.preventDefault(), t.nudgeFromGrip(o.dataset.drag, e.key === "ArrowUp" ? "up" : "down");
	else if (r.dataset?.input === "title" && (e.key === "Enter" || e.key === "Escape")) {
		if (e.isComposing) return;
		e.preventDefault(), t.endRename(e.key === "Enter");
	} else if (e.key === "Escape" && r.id === "search") t.setSearching(!1), t.focusAction({ act: "search-toggle" });
	else if (e.key === "Escape") {
		if (n.activityOpen || n.remindersOpen) {
			e.preventDefault(), t.closeCenters(!0);
			return;
		}
		if (n.confirmRemoved) {
			e.preventDefault(), t.dismissRemoved();
			return;
		}
		if (n.confirmClear) {
			e.preventDefault(), t.dismissClear();
			return;
		}
		if (n.popover !== null || n.row?.kind === "menu") {
			e.preventDefault(), t.dismissMenus();
			return;
		}
		n.row === null ? n.adding && t.closeAddForm() : (e.preventDefault(), t.dismissRow());
	} else e.key === "Enter" && !e.isComposing && (e.metaKey || e.ctrlKey) && (r instanceof HTMLInputElement || r instanceof HTMLTextAreaElement) && r.closest(".form") && r.dataset.scope ? (e.preventDefault(), t.submitForm(r.dataset.scope)) : e.key === "Enter" && !e.isComposing && r instanceof HTMLInputElement && (r.dataset.input === "customProject" || r.dataset.input === "tags") && t.submitForm(r.dataset.scope ?? "");
}
// src/ui/panel-input.ts
function ns(e, t, n, r) {
	let i = r.formIn(n);
	if (!i) return;
	let a = i.deadline, o = a.kind === "instant" ? Oe(a.at) : a.kind === "time" ? a.local : "";
	if (!t && e !== "deadline-offset") r.changeForm(n, {
		remindBeforeMinutes: void 0,
		deadline: { kind: "none" }
	});
	else if (e === "deadline-offset") {
		if (t && !ke(o).includes(Number(t))) return;
		r.changeForm(n, { deadline: t ? {
			kind: "instant",
			at: Number(t)
		} : {
			kind: "time",
			local: o
		} });
	} else r.changeForm(n, { deadline: e === "due" ? {
		kind: "day",
		day: t
	} : Ae(t) });
	n === "edit" && r.state.screen === "calendar" && r.state.row?.kind === "edit" && r.state.row.form.deadline.kind === "day" && (r.state.calendar = {
		day: r.state.row.form.deadline.day,
		undated: !1
	});
}
function rs(e, t) {
	let { state: n } = t, r = e.dataset.scope ?? "";
	switch (e.dataset.input) {
		case "review-day": return Te(e.value) ? (n.review.day = e.value, t.loadReview()) : void 0;
		case "search": {
			let r = t.host.querySelector("#search-clear");
			return n.search = e.value, n.confirmClear = !1, r && (r.hidden = e.value.length === 0), t.publish();
		}
		case "task-title":
			e instanceof HTMLInputElement && t.syncText(e);
			return;
		case "text":
			e instanceof HTMLTextAreaElement && t.formIn(r) && t.inputText(e);
			return;
		case "title":
			t.renameValue(e.value), e instanceof HTMLInputElement && (e.size = Math.max(6, e.value.length));
			return;
		case "customProject": return t.changeForm(r, { customProject: e.value });
		case "tags": return t.changeForm(r, { tags: e.value });
		case "acceptance": return e instanceof HTMLTextAreaElement && t.grow(e), t.changeForm(r, { acceptance: e.value });
		case "due":
		case "deadline-local": return ns(e.dataset.input, e.value, r, t), t.publish();
	}
}
function is(e, t, n, r, i) {
	let { state: a } = i;
	switch (e) {
		case "priority": {
			let e = Ue.find((e) => e === t);
			e && i.changeForm(n, { priority: e });
			break;
		}
		case "remind-before": {
			let e = t === "" ? void 0 : Number(t);
			(e === void 0 || Pe(e)) && i.changeForm(n, { remindBeforeMinutes: e });
			break;
		}
		case "deadline-offset":
			ns(e, t, n, i);
			break;
		case "review-mode":
			if (t !== "day" && t !== "week") break;
			return a.review.mode = t, i.loadReview();
		case "move-destination":
			a.row?.kind === "move" && a.row.id === r && (a.row = {
				...a.row,
				destination: t
			});
			break;
		case "launch-agent":
		case "launch-project":
		case "launch-workspace": if (a.row?.kind === "launch" && !a.row.busy && !a.row.preview) {
			let n = a.row;
			a.row = {
				...n,
				error: void 0,
				agent: e === "launch-agent" ? t : n.agent,
				form: e === "launch-project" ? en($t(n.form, a.projects, t || "none"), a.projects, a.focusedWorkspaceId) : e === "launch-workspace" ? tn(n.form, a.projects, t) : n.form
			}, e === "launch-agent" && i.setPrefs({ agentKind: t });
		}
	}
	i.publish();
}
// src/ui/panel-request.ts
function as(e) {
	return e instanceof Error ? e.message : String(e);
}
async function U(e) {
	try {
		return await e;
	} catch (e) {
		return {
			ok: !1,
			error: as(e)
		};
	}
}
function os(e) {
	if (!e.ok) throw Error(e.error);
	return e;
}
// src/core/snapshot.ts
async function ss(e, t, n) {
	if ("value" in e) return e.value;
	let { id: r, length: i } = e.transfer, a = "";
	try {
		for (; a.length < i;) {
			let e = await t(r, a.length);
			if (!e.chunk.length || e.next !== a.length + e.chunk.length || e.next > i) throw Error("Invalid snapshot chunk. Refresh the data again.");
			a += e.chunk;
		}
		return JSON.parse(a);
	} finally {
		await n(r);
	}
}
// src/ui/panel-snapshot.ts
function cs(e) {
	let t = Promise.resolve();
	return async function(n, r = () => !0) {
		if (e.closed()) throw Error("Panel closed");
		let i = await n();
		if (e.closed()) throw "transfer" in i && await e.release(i.transfer.id), Error("Panel closed");
		if ("value" in i) return i.value;
		let a = t.then(async () => {
			if (e.closed() || !r()) throw await e.release(i.transfer.id), Error("Snapshot superseded by a newer read.");
			return ss(i, async (t, n) => {
				if (await e.wait(e.interval), e.closed() || !r()) throw Error("Snapshot superseded by a newer read.");
				return e.read(t, n);
			}, e.release);
		});
		return t = a.catch(() => void 0), a;
	};
}
// src/ui/panel-backup.ts
function ls(e) {
	return !!e && typeof e == "object" && !Array.isArray(e);
}
function us(e) {
	if (!ls(e) || e.ok !== !0) return !1;
	let t = e.id, n = e.length;
	return typeof t == "string" && t.length > 0 && typeof n == "number" && Number.isSafeInteger(n) && n >= 0;
}
async function ds(e) {
	if (e.closed()) return;
	let t = await e.prepare();
	if (ls(t) && t.ok === !1 && typeof t.error == "string") return {
		ok: !1,
		error: t.error,
		...t.rescueAvailable === !0 ? { rescueAvailable: !0 } : {}
	};
	if (!us(t)) return {
		ok: !1,
		error: "Invalid backup preparation response."
	};
	try {
		if (e.closed()) return;
		let n = "";
		for (; n.length < t.length;) {
			if (await e.progress(n.length, t.length), e.closed()) return;
			let r = await e.read(t.id, n.length);
			if (e.closed()) return;
			if (!ls(r)) return {
				ok: !1,
				error: "Invalid backup chunk. Prepare the backup again."
			};
			if (r.ok === !1) return typeof r.error == "string" ? {
				ok: !1,
				error: r.error
			} : {
				ok: !1,
				error: "Invalid backup chunk. Prepare the backup again."
			};
			if (r.ok !== !0 || typeof r.chunk != "string" || !Number.isSafeInteger(r.next) || !r.chunk.length || r.next !== n.length + r.chunk.length || r.next > t.length) return {
				ok: !1,
				error: "Invalid backup chunk. Prepare the backup again."
			};
			n += r.chunk;
		}
		return {
			ok: !0,
			source: n
		};
	} finally {
		await e.release(t.id);
	}
}
// src/ui/panel-import.ts
async function fs(e) {
	if (e.closed()) throw Error("Panel closed");
	if (e.source.length <= e.chunkSize) return e.direct(e.source);
	let t = await e.begin(e.source.length);
	if (!t || typeof t != "object" || Array.isArray(t)) return {
		ok: !1,
		error: "Invalid import preparation response."
	};
	let n = t;
	if (n.ok === !1) return typeof n.error == "string" ? {
		ok: !1,
		error: n.error
	} : {
		ok: !1,
		error: "Invalid import preparation response."
	};
	if (n.ok !== !0 || typeof n.id != "string" || !n.id) return {
		ok: !1,
		error: "Invalid import preparation response."
	};
	let r = n.id;
	try {
		if (!Number.isSafeInteger(n.length) || n.length !== e.source.length) return {
			ok: !1,
			error: "Invalid import preparation response."
		};
		for (let t = 0; t < e.source.length; t += e.chunkSize) {
			if (await e.progress(t, e.source.length), e.closed()) throw Error("Panel closed");
			let n = e.source.slice(t, t + e.chunkSize), i = await e.append(r, t, n);
			if (!i || typeof i != "object" || Array.isArray(i)) return {
				ok: !1,
				error: "Invalid import acknowledgement. Nothing was submitted."
			};
			let a = i;
			if (a.ok === !1) return typeof a.error == "string" ? {
				ok: !1,
				error: a.error
			} : {
				ok: !1,
				error: "Invalid import acknowledgement. Nothing was submitted."
			};
			if (a.ok !== !0 || typeof a.received != "number" || !Number.isSafeInteger(a.received) || a.received !== t + n.length) return {
				ok: !1,
				error: "Invalid import acknowledgement. Nothing was submitted."
			};
		}
		if (e.closed()) throw Error("Panel closed");
		return await e.submit(r);
	} finally {
		await e.release(r);
	}
}
// src/ui/export-name.ts
function ps(e) {
	let t = e.normalize("NFKC").toLowerCase().replace(/[<>:"/\\|?*\u0000-\u001f]+/gu, "-").replace(/\s+/gu, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "").replace(/[. ]+$/gu, ""), n = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/u.test(t) ? `taskharbor-${t}` : t;
	return `${n && n !== "." && n !== ".." ? n : "to-dos"}.md`;
}
// src/ui/task-form-change.ts
function ms(e) {
	return e === "add" || e === "edit";
}
function hs(e, t, n, r, i) {
	if (!t || !t.text.split("\n")[0].trim() || !Me(t.deadline)) return { kind: "invalid" };
	if (e === "add") {
		let { id: e, now: n, list: r } = i(), a = {
			...Pt(t),
			id: e,
			createdAt: n,
			done: !1,
			completionPolicy: t.completionPolicy ?? "manual"
		};
		return r !== "default" && (a.list = r), {
			kind: "change",
			change: {
				kind: "create",
				todo: a
			}
		};
	}
	if (!r || r.id !== t.id) return { kind: "stale" };
	let a = n.find((e) => e.id === r.id);
	if (!a) return { kind: "stale" };
	let { text: o, acceptance: s, project: c, binding: l, priority: u, tags: d, due: f, deadlineAt: p, remindBeforeMinutes: m, completionPolicy: h, ...g } = r.before, _ = kn(a, {
		...g,
		...Pt(t)
	}, r.before);
	return _ ? {
		kind: "change",
		change: _
	} : { kind: "unchanged" };
}
// src/ui/panel-controller.ts
var gs = "prefs", _s = "draft", vs = 6e4, ys = [
	{
		value: "claude",
		label: "Claude Code"
	},
	{
		value: "codex",
		label: "Codex"
	},
	{
		value: "gemini",
		label: "Gemini"
	},
	{
		value: "opencode",
		label: "OpenCode"
	},
	{
		value: "cursor",
		label: "Cursor"
	},
	{
		value: "copilot",
		label: "Copilot"
	},
	{
		value: "amp",
		label: "Amp"
	},
	{
		value: "aider",
		label: "Aider"
	},
	{
		value: "goose",
		label: "Goose"
	}
];
function bs(e) {
	let t = Bt(), n = Fo(t, pe), r = !1, i = [], a = new AbortController(), o = {
		menu: /* @__PURE__ */ new Set(),
		center: /* @__PURE__ */ new Set()
	}, s = Po(e), c = Go(e, ee, () => t.prefs.language);
	function l(e) {
		e && i.push(e);
	}
	let u;
	function d(t) {
		t && [...e.querySelectorAll("[data-act]")].find((e) => e.dataset.act === t.act && e.dataset.id === t.id && e.dataset.value === t.value)?.focus({ preventScroll: !0 });
	}
	function f(n) {
		u = {
			act: n.dataset.act,
			id: n.dataset.id,
			value: n.dataset.value
		}, t.popover && t.row?.kind === "menu" && (t.row = null), b();
		let r = e.querySelector(".popover[role=\"menu\"] button:not(:disabled), .popover[role=\"dialog\"] input:not(:disabled)");
		r ? r.focus() : d(u);
	}
	function p() {
		let e = t.row;
		if (!(e?.kind === "launch" && e.busy)) {
			if (e?.kind === "edit") return ye("edit");
			be(), b(), e && d({
				act: e.kind === "launch" ? "launch" : "menu",
				id: e.id
			});
		}
	}
	let m, h, g = 0;
	function _() {
		if (c.field) return c.close();
		t.popover ? (t.popover = null, b(), d(u)) : t.adding ? ye("add") : p();
	}
	function v(t) {
		r || t !== g || (d(m), e.contains(document.activeElement) || d(m?.id ? {
			act: "menu",
			id: m.id
		} : { act: "add-toggle" }), m = void 0);
	}
	function y(e) {
		e.style.height = "auto", e.style.height = `${e.scrollHeight + 2}px`;
	}
	function b() {
		if (r) return;
		let e = Do(t);
		if (e && !h) {
			let e = document.activeElement?.closest("[data-act]"), n = t.row;
			m = e?.dataset.act ? {
				act: e.dataset.act,
				id: e.dataset.id,
				value: e.dataset.value
			} : t.adding ? { act: "add-toggle" } : n ? {
				act: n.kind === "launch" ? "launch" : "edit",
				id: n.id
			} : void 0;
		}
		e?.key !== h && (c.close(), h && (t.popover = null)), e && e.key !== h && g++;
		let n = g;
		h = e?.key, s.render({
			state: t,
			events: At,
			kinds: ys,
			dismiss: _,
			closed: () => v(n),
			importFile: tt
		}), S(Date.now());
	}
	let x;
	function S(e) {
		clearTimeout(x);
		let n = vs - e % vs;
		for (let r of t.todos) {
			if (r.done || r.archivedAt !== void 0) continue;
			let t = r.deadlineAt === void 0 ? void 0 : Le(r, e);
			t !== void 0 && (n = Math.min(n, t - e));
		}
		x = setTimeout(() => {
			if (t.popover || t.renaming) {
				S(Date.now());
				return;
			}
			let e = t.row || t.screen === "review" || t.screen === "calendar";
			b(), e && S(Date.now());
		}, n);
	}
	function C(t, n) {
		let r = [...e.querySelectorAll(`[data-input="${t}"]`)].find((e) => (e.dataset.scope ?? "") === n);
		r?.focus(), (r instanceof HTMLTextAreaElement || r instanceof HTMLInputElement && r.type === "text") && r.setSelectionRange(r.value.length, r.value.length);
	}
	function w(e = !1) {
		if (!t.activityOpen && !t.remindersOpen) return;
		let n = document.activeElement?.closest(".center-popover"), r = t.activityOpen ? "activity-toggle" : "reminders-toggle";
		t.activityOpen = !1, t.remindersOpen = !1, b(), (e || n) && d({ act: r });
	}
	window.addEventListener("scroll", () => w(), {
		passive: !0,
		signal: a.signal
	}), window.addEventListener("resize", () => w(), { signal: a.signal }), e.addEventListener("scroll", (e) => {
		e.target instanceof Element && e.target.id === "app" && w();
	}, {
		capture: !0,
		passive: !0,
		signal: a.signal
	});
	function ee(e) {
		let t = e.dataset.scope ?? "", n = ge(t);
		if (!n) return;
		let [r, ...i] = n.text.split("\n"), a = e.dataset.input === "task-title" ? [e.value, ...i].join("\n") : r + (e.value ? `\n${e.value}` : "");
		M(t, { text: a }), e instanceof HTMLTextAreaElement && y(e), b();
	}
	let te = Lo(t, b), T = te.show, E = zo(() => t.draft, (e) => orca.storage.set(_s, e), (e) => {
		r ? console.error("Could not save panel draft", e) : T("danger", "Could not save: {error}", void 0, { error: as(e) });
	});
	function ne() {
		return Ee(Date.now());
	}
	function re() {
		return gn(t, Date.now());
	}
	let ie = 0, ae = 0;
	async function D() {
		if (r) return;
		let e = ++ie, n = t.todoLoad.status !== "ready";
		n && (t.todoLoad = { status: "loading" }, b());
		try {
			let n = ft(await F(() => orca.plugin.request("todo.snapshot"), () => e === ie));
			if (e !== ie || ae) return;
			JSON.stringify(n) !== JSON.stringify(t.todos) && (t.todos = n, b()), e === ie && (t.todoLoad = { status: "ready" }, b());
		} catch (r) {
			if (e === ie) {
				let e = as(r);
				n && (t.todoLoad = {
					status: "error",
					message: e
				}), T("danger", "Could not refresh to-dos: {error}", void 0, { error: e }), b();
			}
		}
	}
	async function oe(e, t, n) {
		if (r) return !1;
		if (e.length === 0) return !0;
		if (ae++, await de, r) return ae--, !1;
		let i = await U(orca.plugin.request("todo.change", { changes: e }));
		return ae--, await D(), i.ok ? i.conflicts.length > 0 ? (T("danger", "The to-do changed elsewhere. Your draft is still here. Reopen the latest copy before retrying.", i.undo), !1) : (t && i.undo && T("neutral", t, i.undo, n), !0) : (T("danger", "Could not save to-dos: {error}", void 0, { error: i.error }), !1);
	}
	async function se(e) {
		let n = Rt(t.undoPending, e.token);
		if (n.length === t.undoPending.length) return;
		t.undoPending = n, b();
		let r = await U(orca.plugin.request("todo.undo", { token: e.token }));
		await D(), await A(), r.ok ? (te.removeUndo(e.token), t.undoPending = zt(t.undoPending, e.token), b(), r.restored < e.count && T("neutral", "Undid {restored} of {count} applicable changes.", void 0, {
			restored: r.restored,
			count: e.count
		})) : (t.undoPending = zt(t.undoPending, e.token), b(), T("danger", "Could not undo: {error}", void 0, { error: r.error }));
	}
	async function O(e) {
		if (!e.removedTarget || e.binding) return;
		let t = await U(orca.plugin.request("todo.keepRemoved", {
			id: e.id,
			removedTarget: e.removedTarget
		}));
		if (await D(), !t.ok) return T("danger", "{error}", void 0, { error: t.error });
		T("neutral", "Kept \"{title}\" without a binding.", t.undo, { title: Ht(e) });
	}
	async function k(e) {
		let t = await U(orca.plugin.request("todo.deleteRemoved", { todos: e }));
		if (await D(), !t.ok) return T("danger", "{error}", void 0, { error: t.error });
		T("neutral", "Deleted {count} affected to-dos.", t.undo, { count: t.count });
	}
	async function ce(e, t) {
		let n = await U(orca.plugin.request("todo.complete", {
			id: e.id,
			done: t
		}));
		n.ok || T("danger", "Could not update completion: {error}", void 0, { error: n.error });
	}
	async function le(e, n) {
		let { id: i, terminalId: a, sessionId: o, hostId: s, workspaceId: c, environmentId: l, sentAt: u, reviewAt: d } = e.dataset;
		if (!i || !u || !d) return;
		let f = o && s && c ? {
			sessionId: o,
			hostId: s,
			workspaceId: c
		} : a ? { terminalId: a } : void 0;
		if (!f) return;
		let p = Number(d), m = Number(u);
		if (!P(p) || !P(m)) return;
		let h = Qn(i, m, p);
		if (!t.reviewSubmitting.includes(h)) {
			t.reviewSubmitting = [...t.reviewSubmitting, h], b();
			try {
				let e = await U(orca.plugin.request("todo.review", {
					id: i,
					link: {
						...f,
						...l ? { environmentId: l } : {},
						sentAt: m
					},
					at: p,
					action: n
				}));
				await D(), !e.ok && !r && T("danger", "Could not review agent result: {error}", void 0, { error: e.error });
			} finally {
				t.reviewSubmitting = t.reviewSubmitting.filter((e) => e !== h), b();
			}
		}
	}
	let ue = 0, de = Promise.resolve(), fe = 0;
	async function A() {
		if (r) return;
		let e = ++fe, n = t.prefsLoad.status !== "ready";
		n && (t.prefsLoad = { status: "loading" }, b());
		try {
			let n = Et(await F(() => orca.plugin.request("prefs.snapshot")));
			if (r || e !== fe || ue) return;
			JSON.stringify(n) !== JSON.stringify(t.prefs) && (t.prefs = n), t.prefsLoad = { status: "ready" }, b();
		} catch (r) {
			if (e === fe) {
				let e = as(r);
				n && (t.prefsLoad = {
					status: "error",
					message: e
				}), T("danger", "Could not refresh preferences: {error}", void 0, { error: e }), b();
			}
		}
	}
	function j(e) {
		if (r) return;
		let n = t.prefs, i = {
			...n,
			...e
		};
		t.prefs = i, ue++, de = de.then(async () => {
			if (r) return;
			let e = await U(orca.plugin.request("prefs.change", {
				before: n,
				after: i
			}));
			e.ok || T("danger", "Could not save preferences: {error}", void 0, { error: e.error });
		}).finally(async () => {
			ue--, !r && !ue && await A();
		});
	}
	function pe() {
		E.schedule();
	}
	let me = 0;
	async function he() {
		if (r) return;
		let e = ++me, n = await U(orca.plugin.request("projects.list"));
		e === me && (t.projects = n.ok ? n.projects : [], t.projectLabels = n.ok ? n.labels : [], t.coverage = n.ok ? n.coverage : {
			projects: "unavailable",
			workspaces: "unavailable"
		}, b());
	}
	let ge = n.form, M = n.change;
	function _e() {
		return Array.from(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16)), (e) => e.toString(16).padStart(2, "0")).join("");
	}
	function ve(e) {
		if (!ms(e)) return;
		let r = t.row, i = r?.kind === "edit" ? {
			id: r.id,
			before: r.before
		} : void 0, a = hs(e, ge(e), t.todos, i, () => ({
			id: _e(),
			now: Date.now(),
			list: e === "add" && t.quick ? t.quick.list : t.prefs.list
		}));
		if (a.kind === "invalid") return;
		if (a.kind === "stale") {
			T("danger", "This to-do was removed elsewhere. Your draft is still here.");
			return;
		}
		if (a.kind === "unchanged") return ye(e);
		let o = n.beginSave(e);
		o && (b(), oe([a.change]).then((e) => o.finish(e), (e) => {
			o.finish(!1), T("danger", "Could not save: {error}", void 0, { error: as(e) });
		}).finally(b));
	}
	function ye(e) {
		n.close(e) && b();
	}
	function be() {
		t.row?.kind !== "edit" && (t.row = null), t.popover === "pick-move-destination" && (t.popover = null);
	}
	function xe(e) {
		return t.todos.find((t) => t.id === e);
	}
	let Se = 0;
	async function Ce() {
		if (r) return;
		let e = ++Se;
		try {
			let n = await F(async () => os(await orca.plugin.request("launch.list")), () => e === Se);
			if (e !== Se || JSON.stringify(t.launches) === JSON.stringify(n)) return;
			t.launches = n, b();
		} catch (t) {
			e === Se && T("danger", "{error}", void 0, { error: as(t) });
		}
	}
	async function we(e = !1) {
		if (!(r || t.activityBusy)) {
			t.activityBusy = !0, b();
			try {
				let n = await F(async () => os(await orca.plugin.request("activity.list", {
					limit: 50,
					...e && t.activity.next ? { before: t.activity.next } : {}
				})));
				t.activity = {
					items: e ? [...t.activity.items, ...n.items] : n.items,
					...n.next ? { next: n.next } : {}
				};
			} catch (e) {
				T("danger", "{error}", void 0, { error: as(e) });
			} finally {
				t.activityBusy = !1, b();
			}
		}
	}
	let De = 0;
	async function Oe() {
		if (r) return;
		let e = ++De;
		t.review = {
			...t.review,
			data: { status: "loading" },
			limit: 50
		}, b();
		try {
			let n = In(t.review.day, t.review.mode), r = Intl.DateTimeFormat().resolvedOptions().timeZone, i = await F(async () => os(await orca.plugin.request("review.snapshot", {
				from: n.from,
				to: n.to
			})), () => e === De);
			if (e !== De) return;
			if (i.from !== n.from || i.to !== n.to) throw Error("Review snapshot does not match the selected period.");
			t.review = {
				...t.review,
				data: {
					status: "ready",
					snapshot: i,
					period: n,
					timezone: r
				}
			};
		} catch (n) {
			e === De && (t.review = {
				...t.review,
				data: {
					status: "error",
					message: as(n)
				}
			});
		} finally {
			e === De && t.screen === "review" && b();
		}
	}
	let F = cs({
		closed: () => r,
		interval: 250,
		wait: (e) => new Promise((t) => setTimeout(t, e)),
		release: je,
		read: async (e, t) => os(await U(orca.plugin.request("backup.read", {
			id: e,
			offset: t
		})))
	});
	async function ke(e = !1) {
		if (!t.transfer) {
			t.transfer = {
				kind: "backup",
				processed: 0,
				total: 0
			}, t.preparedBackup = void 0, t.rescueBackup = void 0, t.popover = null, b();
			try {
				if (await de, r) return;
				let n = await ds({
					closed: () => r,
					prepare: async () => U(e ? orca.plugin.request("backup.prepare", { rescue: !0 }) : orca.plugin.request("backup.prepare")),
					read: async (e, t) => U(orca.plugin.request("backup.read", {
						id: e,
						offset: t
					})),
					release: je,
					progress: async (e, t) => Ae("backup", e, t)
				});
				if (!n) return;
				if (!n.ok) {
					n.rescueAvailable ? t.rescueBackup = "available" : T("danger", n.error);
					return;
				}
				t.preparedBackup = n.source, e && (t.rescueBackup = "prepared");
			} finally {
				t.transfer = void 0, b(), t.rescueBackup && d({ act: t.rescueBackup === "available" ? "backup-rescue" : "backup-save" });
			}
		}
	}
	async function Ae(e, n, i) {
		if (r) throw Error("Panel closed");
		t.transfer = {
			kind: e,
			processed: n,
			total: i
		}, b(), await new Promise((e) => setTimeout(e, 250));
	}
	async function je(e) {
		let t = await U(orca.plugin.request("transfer.release", { id: e }));
		t.ok || T("danger", "Could not release temporary transfer: {error}", void 0, { error: t.error });
	}
	async function Me(n) {
		if (n.done || n.archivedAt !== void 0) return;
		if (Gn(t, n.id)) return T("danger", "This to-do ID is duplicated. No single record was changed.");
		if (t.row?.kind === "edit") return T("neutral", "Save or cancel your edit first.");
		let r = {
			kind: "launch",
			id: n.id,
			form: Nt(n),
			agent: t.prefs.agentKind,
			busy: !0
		};
		if (t.popover = null, t.row = r, b(), await Promise.all([he(), Ce()]), t.row === r) {
			if (Gn(t, n.id)) return be(), T("danger", "This to-do ID is duplicated. No single record was changed.");
			t.row = {
				...r,
				form: en(r.form, t.projects, t.focusedWorkspaceId),
				busy: !1,
				result: t.launches.find((e) => e.todoId === n.id && e.state === "unknown")
			}, b(), e.querySelector(".launch-form .picker-trigger:not(:disabled), .launch-form [role=\"status\"]")?.focus();
		}
	}
	async function Ne() {
		if (t.row?.kind !== "launch" || t.row.busy || t.row.form.binding?.kind !== "workspace") return;
		let n = {
			...t.row,
			busy: !0,
			error: void 0
		}, r = t.row.form.binding;
		t.row = n, b();
		let i = await U(orca.plugin.request("launch.prepare", {
			todoId: n.id,
			agent: n.agent,
			target: {
				hostId: r.hostId,
				projectId: r.projectId,
				workspaceId: r.workspaceId
			}
		}));
		t.row === n && (t.row = {
			...n,
			busy: !1,
			...i.ok ? { preview: i.preview } : { error: i.error }
		}, b(), e.querySelector(i.ok ? ".launch-summary" : ".launch-form [role=\"alert\"]")?.focus());
	}
	async function Pe(n = !1) {
		if (t.row?.kind !== "launch" || t.row.busy) return;
		let r = t.row.preview?.id ?? (t.row.result?.state === "unknown" ? t.row.result.id : void 0);
		if (!r) return;
		let i = {
			...t.row,
			busy: !0,
			error: void 0
		};
		t.row = i, b();
		let a = await U(n ? orca.plugin.request("launch.recover", { id: r }) : orca.plugin.request("launch.submit", { id: r }));
		await Promise.all([D(), Ce()]), t.row === i && (t.row = {
			...i,
			busy: !1,
			...a.ok ? { result: a.result } : {
				...a.error.endsWith("Review a fresh preview.") || a.error === "The to-do changed after preview. Nothing was launched." ? { preview: void 0 } : {},
				error: a.error
			}
		}, b(), e.querySelector(a.ok ? ".launch-form [role=\"status\"]" : ".launch-form [role=\"alert\"]")?.focus());
	}
	async function Fe(e) {
		if (Gn(t, e.id)) return;
		let n = (t.row?.kind === "launch" && t.row.id === e.id ? t.row.result : void 0)?.target ?? t.launches.find((t) => t.todoId === e.id && t.state === "unknown")?.target ?? e.launch?.target ?? t.launches.filter((t) => t.todoId === e.id && t.receipt).at(-1)?.target;
		if (!n) return;
		let { hostId: r, projectId: i, workspaceId: a } = n.binding, o = await U(orca.plugin.request("workspace.open", {
			hostId: r,
			projectId: i,
			workspaceId: a
		}));
		o.ok || T("danger", "{error}", void 0, { error: o.error });
	}
	let Ie = 0;
	async function Re() {
		if (r) return;
		let e = ++Ie;
		try {
			let n = wr(await orca.storage.get(yr));
			if (Ie !== e) return;
			t.reminders = n, b();
		} catch (t) {
			Ie === e && T("danger", "Could not load reminders: {error}", void 0, { error: as(t) });
		}
	}
	async function ze(e, t) {
		let { id: n, version: r, at: i, value: a } = e.dataset;
		if (n === void 0 || !r || !i) return;
		let o = {
			id: n,
			version: r,
			at: Number(i)
		}, s = t === "dismiss" ? {
			...o,
			action: t
		} : Sr(a) ? {
			...o,
			action: t,
			delay: a
		} : void 0;
		if (!s) return;
		let c = await U(orca.plugin.request("reminder.act", s));
		c.ok || T("danger", "Could not update reminder: {error}", void 0, { error: c.error }), await Re();
	}
	async function Be(e) {
		let t = e.binding;
		if (t?.kind !== "workspace") return;
		be(), b();
		let { hostId: n, projectId: r, workspaceId: i } = t, a = await U(orca.plugin.request("workspace.open", {
			hostId: n,
			projectId: r,
			workspaceId: i
		}));
		a.ok || (T("danger", "Could not open {name}: {error}", void 0, {
			name: t.workspaceName,
			error: a.error
		}), he());
	}
	function Ve(e, n) {
		be(), e.some((e, n) => e.id !== t.todos[n]?.id) && oe([{
			kind: "reorder",
			ids: e.map((e) => e.id),
			expectedIds: t.todos.map((e) => e.id)
		}]).then((e) => {
			e && !r && (j({ sort: "manual" }), b());
		}).catch((e) => T("danger", "Could not save to-dos: {error}", void 0, { error: as(e) })).finally(() => {
			n && !r && requestAnimationFrame(() => {
				let e = He(n);
				e?.focus(), e?.closest(".row")?.scrollIntoView({ block: "nearest" });
			});
		}), b();
	}
	function He(t) {
		return [...e.querySelectorAll("[data-drag]")].find((e) => e.dataset.drag === t);
	}
	function Ue(e, n) {
		Ve(yn(t.todos, re(), e, n), e);
	}
	let We = Ho(e, {
		tasks: () => t.todos,
		visible: re,
		commit: Ve
	});
	function Ge() {
		n.startRename(), b();
	}
	function Ke(e) {
		if (!t.renaming) return;
		let r = n.finishRename(e);
		r && (t.prefs.lists.find((e) => e.id === r.id)?.title === r.before ? j(kt(t.prefs, r.id, r.value)) : T("danger", "The list changed elsewhere. The name was not saved.")), b();
	}
	function qe(e) {
		t.prefs.lists.some((t) => t.id === e) && (j({ list: e }), t.popover = null, be(), t.confirmClear = !1, b());
	}
	let Je = !1;
	async function Ye() {
		if (Je) return;
		Je = !0;
		let e = t.confirmList;
		if (!e) Je = !1;
		else {
			t.confirmList = null, t.popover = null, b();
			try {
				if (await de, r) return;
				let t = await U(orca.plugin.request("todo.deleteList", e));
				if (await D(), await A(), !t.ok) {
					T("danger", "Could not delete the list: {error}", void 0, { error: t.error });
					return;
				}
				b(), T("neutral", "Deleted \"{title}\" and {count} to-do(s).", t.undo, {
					title: e.title,
					count: t.count
				});
			} finally {
				Je = !1;
			}
		}
	}
	let Xe;
	function Ze(e) {
		Xe?.(e && t.rescuePreview?.canRestore === !0), Xe = void 0;
	}
	async function Qe(e, n) {
		let i = await F(async () => os(await U(orca.plugin.request("import.preview", e))));
		if (r) return;
		if (!i) return U(orca.plugin.request("todo.import", e));
		n(), t.rescuePreview = i;
		let a = new Promise((e) => {
			Xe = e;
		});
		b();
		let o = await a;
		if (t.rescuePreview = void 0, b(), o && !r) return U(orca.plugin.request("todo.import", {
			...e,
			digest: i.digest
		}));
	}
	async function $e(e, t) {
		return fs({
			source: e,
			chunkSize: Xo,
			closed: () => r,
			direct: (e) => Qe({ source: e }, t),
			begin: (e) => U(orca.plugin.request("import.begin", { length: e })),
			append: (e, t, n) => U(orca.plugin.request("import.append", {
				id: e,
				offset: t,
				chunk: n
			})),
			submit: (e) => Qe({ transferId: e }, t),
			release: je,
			progress: (e, t) => Ae("import", e, t)
		});
	}
	async function et(e) {
		if (t.transfer) return T("neutral", "Wait for the current backup or import to finish.");
		if (new TextEncoder().encode(e).length > 16777216) return T("danger", "Import file exceeds the 16 MiB file limit.");
		t.transfer = {
			kind: "import",
			processed: 0,
			total: e.length
		}, b();
		let n = !1;
		try {
			if (await de, r) return;
			let i = await $e(e, () => {
				n = !0;
			});
			if (!i) return;
			if (!i.ok) throw Error(i.error);
			if (await A(), await D(), i.rescued) return await Ce(), t.activityOpen && await we(), T("success", "Rescue backup restored. Keep the file. This restore has no in-app undo.");
			if (i.activityCount || i.launchCount) return t.activityOpen && await we(), T("neutral", "Imported {count} to-do(s), {activityCount} activity record(s), and {launchCount} launch record(s). Undo affects only added to-dos.", i.undo, {
				count: i.count,
				activityCount: i.activityCount ?? 0,
				launchCount: i.launchCount ?? 0
			});
			if (!i.count) return T("neutral", i.lists.length ? "Imported {count} list(s)." : "Nothing new in that file.", void 0, { count: i.lists.length });
			let a = i.count === 1 ? "Imported {count} to-do." : "Imported {count} to-dos.";
			T("neutral", a, i.undo, { count: i.count });
		} catch (e) {
			r || T("danger", "Could not import to-dos: {error}", void 0, { error: N(t.prefs.language)(as(e)) });
		} finally {
			t.transfer = void 0, b(), n && !r && d({ act: "import" });
		}
	}
	function tt(e) {
		if (e.size > 16777216) return T("danger", "Import file exceeds the 16 MiB file limit.");
		e.text().then((e) => {
			if (!r) return et(e);
		}).catch((e) => T("danger", "Could not read the file: {error}", void 0, { error: as(e) }));
	}
	async function nt(t) {
		return Vo({
			direct: () => navigator.clipboard.writeText(t),
			closed: () => r,
			fallback: () => {
				let n = document.createElement("textarea");
				n.value = t, n.style.position = "fixed", n.style.opacity = "0";
				let i = document.activeElement;
				e.append(n);
				try {
					return n.select(), document.execCommand("copy");
				} finally {
					n.remove(), !r && i instanceof HTMLElement && e.contains(i) && i.focus();
				}
			}
		});
	}
	async function rt() {
		t.popover = null, b();
		try {
			let { path: e } = await orca.plugin.request("inbox.path");
			if (r) return;
			let t = await nt(Yo(e));
			T(t ? "success" : "danger", t ? "Copied. Paste it to an agent." : "Could not copy to the clipboard.");
		} catch (e) {
			T("danger", "Could not copy: {error}", void 0, { error: as(e) });
		}
	}
	function at() {
		n.openAdd() && (he(), b(), C(t.quick ? "quick-source" : "task-title", "add"));
	}
	function ot(n, r = !1) {
		t.calendar = {
			day: n,
			undated: !1
		}, t.confirmClear = !1, b(), r && e.querySelector(`[data-calendar-day="${n}"]`)?.focus();
	}
	function st(t) {
		n.search(t), b(), t && e.querySelector("#search")?.focus();
	}
	function ct(e, t = !1) {
		e && n.openEdit(e) && (b(), C(t ? e.due ? "due" : "deadline-local" : "task-title", "edit"));
	}
	function I(e, t) {
		n.menu(e), f(t);
	}
	function lt(t, n) {
		I(t, n), e.querySelector(".picker-popover [role=\"menuitemradio\"][aria-checked=\"true\"]:not(:disabled)")?.focus();
	}
	function ut(e) {
		n.screen(e), b();
		let t = {
			act: "screen",
			value: e === "calendar" ? "tasks" : e
		};
		h ? m = t : d(t), e === "review" && Oe();
	}
	let dt = {
		screen: ({ value: e }) => {
			(e === "tasks" || e === "calendar" || e === "review" || e === "review-queue") && ut(e);
		},
		"calendar-toggle": () => {
			n.screen(t.calendarOpen ? "tasks" : "calendar"), b(), t.calendarOpen && d({ act: "calendar-panel-toggle" });
		},
		"calendar-panel-toggle": () => {
			n.screen("tasks"), b(), d({ act: "calendar-toggle" });
		},
		"search-toggle": () => st(!t.searching),
		"search-clear": () => {
			t.search = "", t.confirmClear = !1, b(), e.querySelector("#search")?.focus();
		},
		"settings-toggle": ({ control: t }) => {
			I("settings", t), e.querySelector("[data-act=\"settings-language\"][aria-checked=\"true\"]")?.focus();
		},
		"settings-language": ({ value: e }) => {
			(e === "auto" || e === "en" || e === "zh-CN") && (j({ language: e }), t.popover = null, b(), d({ act: "settings-toggle" }));
		},
		"lists-toggle": ({ control: e }) => {
			t.confirmList = null, I("lists", e);
		},
		"lists-manage": ({ control: e }) => {
			t.confirmList = null, I("lists-manage", e);
		},
		"filter-toggle": ({ control: e }) => I("filter", e),
		"clear-filters": () => {
			j({
				scope: "all",
				hiddenProjects: [],
				hiddenPriorities: [],
				tags: [],
				due: "any"
			}), t.confirmClear = !1, st(!1);
		},
		"group-due": ({ scope: e, value: n }) => {
			!it(e) || n !== "overdue" && n !== "today" || (j({
				scope: e,
				due: n,
				view: "open"
			}), be(), t.confirmClear = !1, t.popover = null, b());
		},
		"pick-scope-toggle": ({ control: e }) => lt("pick-scope", e),
		"pick-scope": ({ value: e }) => {
			it(e) && (j({ scope: e }), be(), t.confirmClear = !1, t.popover = null, b(), d({ act: "pick-scope-toggle" }));
		},
		"pick-sort-toggle": ({ control: e }) => lt("pick-sort", e),
		"title-edit": Ge,
		"list-pick": ({ value: e }) => {
			qe(e), d(u);
		},
		"list-new": () => {
			j(Ot(t.prefs, `l${_e()}`, "New list")), be(), n.startRename(), b();
		},
		"list-delete": () => {
			t.confirmList = {
				...Dt(t.prefs),
				todos: structuredClone(sn(t))
			}, b();
		},
		"list-delete-no": () => {
			t.confirmList = null, b();
		},
		"list-delete-yes": () => {
			Ye();
		}
	}, pt = {
		"add-toggle": () => {
			t.adding ? ye("add") : at();
		},
		"calendar-add": at,
		"form-submit": ({ scope: e }) => ve(e),
		"form-cancel": ({ scope: e }) => ye(e),
		"quick-toggle": () => {
			n.toggleQuick(Date.now()) && (b(), C(t.quick ? "quick-source" : "task-title", "add"));
		},
		"quick-choice": ({ control: t }) => {
			if (!(t instanceof HTMLSelectElement)) return;
			n.quickChoice(Number(t.dataset.quickReference), t.value), b();
			let r = e.querySelector("select[data-quick-reference]:not(:disabled)");
			r ? r.focus() : C("task-title", "add");
		},
		"quick-list": ({ control: e }) => {
			e instanceof HTMLSelectElement && (n.quickList(e.value), b());
		},
		"dialog-close": ({ scope: e }) => {
			e ? ye(e) : p();
		},
		"row-close": p,
		edit: ({ task: e }) => ct(e),
		"edit-deadline": ({ task: e }) => ct(e, !0),
		"refresh-directory": () => {
			he();
		}
	};
	for (let e of Ft) {
		let n = `pick-${e}`;
		pt[`${n}-toggle`] = ({ control: e }) => lt(n, e), pt[n] = ({ scope: r, value: i, control: a }) => {
			t.popover === n && (t.popover = null, a.getAttribute("aria-checked") === "true" ? b() : is(e, i, r, a.dataset.id, St), d(u));
		};
	}
	for (let n of ["project", "workspace"]) pt[`pick-${n}-toggle`] = ({ scope: r, control: i }) => {
		(r === "add" || r === "edit") && (t.pickScope = r, I(`pick-${n}`, i), t.popover && e.querySelector(".picker-popover [role=\"menuitemradio\"]:not(:disabled)")?.focus());
	}, pt[`pick-${n}`] = ({ scope: r, value: i }) => {
		let a = ge(r);
		if (!a || r !== "add" && r !== "edit") return;
		let o = n === "project" ? $t(a, t.projects, i) : tn(a, t.projects, i);
		M(r, o), t.popover = null, t.pickScope = void 0, b(), n === "project" && o.custom ? C("customProject", r) : e.querySelector(`[data-act="pick-${n}-toggle"][data-scope="${r}"]`)?.focus();
	};
	let mt = {
		menu: ({ task: e, control: n }) => {
			if (!e) return;
			let r = t.row?.kind !== "menu" || t.row.id !== e.id;
			t.row = r ? {
				kind: "menu",
				id: e.id
			} : null, t.popover = null, t.activityOpen = !1, t.remindersOpen = !1, f(n);
		},
		fold: ({ task: e }) => {
			e && (t.expanded = bn(t.expanded, e.id), b());
		},
		done: ({ task: e }) => {
			e && (ce(e, !e.done), be(), b());
		},
		archive: ({ task: e }) => {
			e && (be(), oe(Zo(e, {
				kind: "archive",
				at: Date.now()
			}), "Archived \"{title}\".", { title: Ht(e) }), b());
		},
		restore: ({ task: e }) => {
			e && (be(), oe(Zo(e, { kind: "restore" })), b());
		},
		"move-list": ({ task: e }) => {
			e && (t.row = {
				kind: "move",
				id: e.id,
				destination: ""
			}, b());
		},
		"move-to": ({ task: e, value: n }) => {
			let r = t.prefs.lists.find((e) => e.id === n);
			e && e.archivedAt === void 0 && r && (be(), oe(Zo(e, {
				kind: "move",
				list: r.id
			}), "Moved \"{title}\" to {name}.", {
				title: Ht(e),
				name: r.title
			}), b(), d({ act: "add-toggle" }));
		},
		delete: ({ task: e }) => {
			e && (t.row = {
				kind: "delete",
				id: e.id,
				before: e
			}, b());
		},
		"delete-yes": ({ control: e }) => {
			let n = t.row;
			n?.kind === "delete" && n.id === e.dataset.id && (t.row = null, oe(Zo(n.before, { kind: "delete" }), "Deleted \"{title}\".", { title: Ht(n.before) }), b(), d({ act: "add-toggle" }));
		},
		"clear-ask": () => {
			t.confirmClear = !0, b(), d({ act: "clear-no" });
		},
		"clear-no": () => {
			t.confirmClear = !1, b(), d({ act: "clear-ask" });
		},
		"clear-yes": () => {
			let e = re().filter((e) => e.done);
			t.confirmClear = !1, oe(e.flatMap((e) => Zo(e, { kind: "delete" })), e.length === 1 ? "Deleted {count} done to-do." : "Deleted {count} done to-dos.", { count: e.length }), b();
		},
		"archive-done": () => {
			let e = re().filter((e) => e.done), t = Date.now();
			oe(e.flatMap((e) => Zo(e, {
				kind: "archive",
				at: t
			})), e.length === 1 ? "Archived {count} done to-do." : "Archived {count} done to-dos.", { count: e.length });
		},
		"move-up": ({ task: e }) => {
			e && Ue(e.id, "up");
		},
		"move-down": ({ task: e }) => {
			e && Ue(e.id, "down");
		},
		"review-accept": ({ control: e }) => {
			le(e, "accept"), be(), b();
		},
		"review-changes": ({ control: e }) => {
			le(e, "changes_requested"), be(), b();
		},
		jump: ({ task: e }) => {
			e && Be(e);
		},
		box: ({ task: e, control: t }) => {
			e && oe(Zo(e, {
				kind: "check",
				index: Number(t.dataset.box)
			}));
		},
		link: ({ control: e }) => {
			let t = e.dataset.href;
			t && orca.shell && orca.shell.openExternal(t).catch((e) => T("danger", "Could not open the link: {error}", void 0, { error: as(e) }));
		}
	}, ht = {
		launch: ({ task: e }) => {
			e && Me(e);
		},
		"launch-preview": () => {
			Ne();
		},
		"launch-confirm": () => {
			Pe();
		},
		"launch-recover": () => {
			Pe(!0);
		},
		"launch-location": ({ task: e }) => {
			e && Fe(e);
		}
	}, gt = {
		"retry-load": () => {
			Promise.all([D(), A()]);
		},
		"activity-toggle": () => {
			let e = n.center("activity");
			b(), d({ act: "activity-toggle" }), e && we();
		},
		"activity-refresh": () => {
			we();
		},
		"activity-more": () => {
			we(!0);
		},
		"reminders-toggle": () => {
			n.center("reminders"), b(), d({ act: "reminders-toggle" });
		},
		"reminder-snooze": ({ control: e }) => {
			ze(e, "snooze");
		},
		"reminder-dismiss": ({ control: e }) => {
			ze(e, "dismiss");
		},
		"reminder-view": ({ task: e }) => {
			if (e && !e.done && e.archivedAt === void 0) {
				if (t.row?.kind === "edit") return T("neutral", "Save or cancel your edit first.");
				t.remindersOpen = !1, n.screen("tasks"), t.row = null, j({
					list: e.list ?? "default",
					view: "open",
					scope: "all",
					hiddenProjects: [],
					hiddenPriorities: [],
					tags: [],
					due: "any"
				}), st(!1), d({
					act: "menu",
					id: e.id
				});
			}
		},
		"targets-toggle": () => {
			t.targetsOpen = !t.targetsOpen, b();
		},
		"targets-delete-ask": () => {
			t.confirmRemoved = t.todos.filter((e) => !e.binding && e.removedTarget?.status === "pending"), b(), d({ act: "targets-delete-no" });
		},
		"targets-delete-no": () => {
			t.confirmRemoved = null, b(), d({ act: "targets-toggle" });
		},
		"targets-delete-yes": () => {
			let e = t.confirmRemoved;
			t.confirmRemoved = null, b(), e?.length && k(e);
		},
		"target-keep": ({ task: e }) => {
			e && O(e);
		},
		"target-delete": ({ task: e }) => {
			e && !e.binding && e.removedTarget?.status === "pending" && (t.confirmRemoved = [e], b());
		},
		"target-edit": ({ task: e }) => {
			if (e) {
				if (t.row?.kind === "edit") return T("neutral", "Save or cancel your edit first.");
				t.targetsOpen = !1, j({
					list: e.list ?? "default",
					view: e.archivedAt === void 0 ? "all" : "archived",
					scope: "all",
					hiddenProjects: [],
					hiddenPriorities: [],
					tags: [],
					due: "any"
				}), n.openEdit(e, "repair-target") && (st(!1), C("project", "edit"));
			}
		},
		"calendar-day": ({ value: e }) => {
			Te(e) && ot(e, !0);
		},
		"calendar-month": ({ value: e }) => {
			(e === "-1" || e === "1") && (ot(qt(t.calendar.day, Number(e))), d({
				act: "calendar-month",
				value: e
			}));
		},
		"calendar-today": () => {
			ot(ne()), d({ act: "calendar-today" });
		},
		"calendar-undated": () => {
			n.calendarDay(t.calendar.day, !0), b(), d({ act: "calendar-undated" });
		},
		"review-refresh": () => {
			Oe();
		},
		"review-more": () => {
			t.review.limit += 50, b();
		},
		"review-metric": ({ value: e }) => {
			let n = e === "overdue" ? e : Nn.find((t) => t === e);
			n && (t.review = {
				...t.review,
				metric: n,
				limit: 50
			}, b(), d({
				act: "review-metric",
				value: n
			}));
		},
		"review-export": ({ value: e }) => {
			let n = Hn(t);
			!n || e !== "md" && e !== "json" || _t(`taskharbor-${n.period.mode}-${n.period.start}.${e}`, e === "md" ? "text/markdown" : "application/json", e === "md" ? Bn(n, t.prefs.language) : JSON.stringify(n, null, 2));
		}
	};
	function _t(e, n, r) {
		Bo({
			suggestedName: e,
			mimeType: n,
			data: r,
			files: orca.files,
			close: () => {
				t.popover = null, b();
			},
			notify: (e, t, n) => T(e, t, void 0, n),
			formatError: as
		});
	}
	let vt = {
		"export-markdown": () => _t(ps(Dt(t.prefs).title), "text/markdown", Jo(t.todos, Dt(t.prefs))),
		"export-json": () => {
			ke();
		},
		"backup-rescue": () => {
			t.rescueBackup === "available" && ke(!0);
		},
		import: () => {
			t.popover = null, b(), e.querySelector("#import-file")?.click();
		},
		"copy-inbox": () => {
			rt();
		},
		"backup-save": () => {
			t.preparedBackup && _t(t.rescueBackup === "prepared" ? `taskharbor-rescue-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json` : "taskharbor-backup.json", "application/json", t.preparedBackup);
		},
		"backup-cancel": () => {
			t.preparedBackup = t.rescueBackup = void 0, b(), d({ act: "export-json" });
		},
		"rescue-confirm": () => Ze(!0),
		"rescue-cancel": () => Ze(!1),
		undo: ({ control: e }) => {
			let n = t.undoReceipts.find((t) => t.token === e.dataset.value);
			n && (te.dismiss(), se(n));
		},
		"toast-close": ({ control: e }) => e.dataset.value ? te.dismissUndo(e.dataset.value) : te.dismiss()
	}, yt = {
		...dt,
		...pt,
		...mt,
		...ht,
		...gt,
		...vt
	};
	function bt(n, i) {
		if (r || !e.contains(i) || i.matches(":disabled")) return;
		let a = xe(i.dataset.id);
		if (!Zn(t, a, n)) return;
		if (t.row?.kind === "edit" && [
			"menu",
			"edit",
			"edit-deadline",
			"move-list",
			"delete"
		].includes(n)) return T("neutral", "Save or cancel your edit first.");
		let o = i.dataset.value ?? "", s = $o(t, n, o);
		s ? (j(s), n === "tab" && (be(), t.confirmClear = !1, t.popover = null), n === "sort" && (t.popover = null), b(), n === "sort" && d({ act: "pick-sort-toggle" })) : yt[n]?.({
			control: i,
			task: a,
			value: o,
			scope: i.dataset.scope ?? ""
		});
	}
	function xt(e) {
		let n = (t) => [...o[t]].some((t) => t.contains(e)), r = !1;
		(t.activityOpen || t.remindersOpen) && !n("center") && (t.activityOpen = !1, t.remindersOpen = !1, r = !0), n("menu") || (t.popover || t.row?.kind === "menu") && (t.popover = null, t.row?.kind === "menu" && (t.row = null), r = !0), r && b();
	}
	let St = {
		state: t,
		host: e,
		formIn: ge,
		changeForm: M,
		setPrefs: j,
		publish: b,
		loadReview: Oe,
		syncText: ee,
		inputText: (e) => c.input(e),
		renameValue: (e) => n.renameValue(e),
		grow: y
	};
	function Ct() {
		t.confirmRemoved = null, b(), d({ act: "targets-toggle" });
	}
	function wt() {
		t.popover = null, t.row?.kind === "menu" && (t.row = null), b(), d(u);
	}
	function Tt(e) {
		ts(e, {
			state: t,
			textCommands: c,
			menuOrigin: () => u,
			focusAction: d,
			publish: b,
			selectCalendarDay: ot,
			nudgeFromGrip: Ue,
			endRename: Ke,
			setSearching: st,
			closeCenters: w,
			dismissRemoved: Ct,
			dismissMenus: wt,
			dismissRow: p,
			closeAddForm: () => ye("add"),
			dismissClear: () => {
				t.confirmClear = !1, b(), d({ act: "clear-ask" });
			},
			submitForm: ve
		});
	}
	let At = {
		protect: (e, t) => (o[e].add(t), () => {
			o[e].delete(t);
		}),
		action: (e, t) => {
			r || bt(e, t);
		},
		input: (e) => {
			r || (e.dataset.input === "quick-source" ? (n.quickSource(e.value), b()) : rs(e, St));
		},
		key: (e) => {
			r || Tt(e);
		},
		backdrop: xt,
		rename: Ke,
		edit: (t) => {
			let n = e.querySelector(".row[data-id=\"" + CSS.escape(t) + "\"]");
			n && bt("edit", n);
		}
	};
	l(orca.storage.onDidChange(({ key: e }) => {
		r || (e === "launches" && Ce(), e === "activity" && t.activityOpen && we(), e === "reminded" && Re(), e === gs && A(), e === "todos" && D());
	})), l(orca.plugin.on("compose", () => {
		r || at();
	}));
	for (let e of ["workspace.created", "workspace.removed"]) l(orca.on(e, () => {
		r || he();
	}));
	l(orca.on("workspace.changed", ({ context: e }) => {
		if (r) return;
		let n = e?.workspaceId ?? null;
		t.focusedWorkspaceId !== n && (t.focusedWorkspaceId = n, t.prefs.scope === "current" && b());
	})), document.addEventListener("visibilitychange", () => {
		document.hidden || t.row || t.popover || b();
	}, { signal: a.signal }), b();
	let jt = n.draftVersion(), Pt = Promise.resolve();
	function It() {
		return Pt = Pt.then(async () => {
			if (r) return;
			let { intent: e, token: n } = await orca.plugin.request("navigation.take");
			!r && e && (e.screen === "tasks" && t.prefs.due !== e.scope && j({ due: e.scope }), ut(e.screen), await orca.plugin.request("navigation.ack", { token: n }));
		}).catch((e) => T("danger", "Could not load: {error}", void 0, { error: as(e) })), Pt;
	}
	let Lt = (async () => {
		let e = orca.storage.get(_s).then((e) => {
			n.restoreDraft(jt, Mt(e)) && b();
		});
		if (await Promise.all([
			D(),
			A(),
			e,
			he(),
			Ce(),
			Re()
		]), r) return;
		let { pending: t } = await orca.plugin.request("compose.take");
		r || (t && at(), l(orca.plugin.on("navigation", () => {
			It();
		})), await It());
	})().catch((e) => T("danger", "Could not load: {error}", void 0, { error: as(e) }));
	function Vt() {
		if (r) return;
		E.stop(), r = !0, Ze(!1), n.stop(), te.stop(), ie++, fe++, me++, Se++, De++, Ie++, clearTimeout(x), a.abort(), We(), c.dispose();
		let e = [];
		for (let t of i) try {
			t.dispose();
		} catch (t) {
			e.push(t);
		}
		if (s.dispose(), e.length) throw AggregateError(e, "Could not detach all panel subscriptions");
	}
	return {
		ready: Lt,
		dispose: Vt
	};
}
// src/ui/main.ts
var xs = document.getElementById("panel-root");
if (!xs) throw Error("Missing TaskHarbor panel root");
var Ss = bs(xs);
window.addEventListener("pagehide", Ss.dispose, { once: !0 });
export { Ss as panel, bs as startPanel };
