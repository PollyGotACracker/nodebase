---
title: React Context 인증 구조 설계
description: "React Context로 인증 상태를 관리하고 토큰 저장과 재발급, 페이지 리디렉션을 처리하는 인증 모듈의 구조를 정리한 문서이다."
type: raw
tags:
  - design
  - react
  - react-router
  - axios
  - authentication
status: draft
sources:
  - id: reactrouter-com-useoutlet
    resource: https://reactrouter.com/api/hooks/useOutlet
    title: "React Router: useOutlet"
  - id: reactrouter-com-navigate
    resource: https://reactrouter.com/api/components/Navigate
    title: "React Router: Navigate"
  - id: axios-http-com-interceptors
    resource: https://axios-http.com/docs/interceptors
    title: "axios: Interceptors"
  - id: developer-mozilla-org-sessionstorage
    resource: https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage
    title: "MDN: Window.sessionStorage"
  - id: cheatsheetseries-owasp-org-html5-security
    resource: https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
    title: "OWASP: HTML5 Security Cheat Sheet"
created: 2025-08-07
modified: 2026-12-22
---

## 구현 목적

React Router와 axios를 사용하는 환경에서 렌더링 전에 인증 상태를 확인하고 리디렉션하는 구조이다.
쿠키를 사용하지 않고, 서버가 access token과 refresh token을 모두 응답 header로 전달하는 경우를 기준으로 한다.

## 요구사항

- 페이지를 렌더링하기 전에 인증 상태를 확인하고 리디렉션한다.
- 쿠키 없이 response header로 전달받은 access token과 refresh token을 사용한다.
- 새로고침 후에도 로그인 상태를 유지한다.
- `401` 응답을 받으면 토큰을 재발급하고 이전 요청을 다시 보낸다.
- 동시에 필요한 재발급은 요청 한 번으로 처리한다.
- 로그인하면 접근하려던 페이지로 이동한다.
- 존재하지 않는 경로에는 404 페이지를 표시한다.

## 환경

- React: Context로 인증 상태 관리
- React Router: `createBrowserRouter`로 route 구성
- axios: interceptor로 토큰 추가와 `401` 응답 처리
- 토큰 저장소: 메모리, 브라우저 `sessionStorage`

## 데이터 흐름

```text
최초 진입(init, Fallback 표시)
  → refresh token 확인
    → 없음: logout → unauthenticated
    → 있음: 재발급 요청
      → 성공: login → authenticated
      → 실패: logout → unauthenticated

API 요청
  → request interceptor가 access token을 header에 추가
  → 401 응답이면 재발급 요청
    → 성공: 이전 요청 다시 전송
    → 실패: logout

인증 상태 변경
  → PrivateRoute / PublicRoute가 페이지 렌더링 또는 리디렉션
```

## 설계 흐름

### 구조

토큰 값과 인증 상태를 분리하고, 리디렉션에 필요한 인증 상태만 state로 관리한다.

| **대상** | **저장 위치** | **설명** |
| :---: | :---: | :--- |
| access token | 메모리 | 새로고침하면 사라지므로 다시 발급받는다. |
| refresh token | `sessionStorage` | 새로고침해도 유지되고 탭을 닫으면 삭제된다. |
| 인증 상태 | Context state | 로딩 화면과 리디렉션을 결정한다. |

`sessionStorage`의 값은 JavaScript로 읽을 수 있어 XSS 공격에 노출될 수 있다. 서버를 변경할 수 있으면 `httpOnly` 쿠키를 사용한다.

```text
src/auth/
├── tokenStore.js
├── AuthContext.jsx
├── AuthRoute.jsx
├── useLogin.js
└── useLogout.js
```

### 토큰 저장소

```js
// tokenStore.js
const REFRESH_TOKEN_KEY = "refreshToken";
let accessToken = null;

export const accessTokenStore = {
  get: () => accessToken,
  set: (token) => {
    accessToken = token;
  },
  remove: () => {
    accessToken = null;
  },
};

export const refreshTokenStore = {
  get: () => sessionStorage.getItem(REFRESH_TOKEN_KEY),
  set: (token) => sessionStorage.setItem(REFRESH_TOKEN_KEY, token),
  remove: () => sessionStorage.removeItem(REFRESH_TOKEN_KEY),
};
```

### 인증 Context

인증 상태는 다음 세 가지이다.

- `init`: 최초 진입 후 토큰을 재발급하는 중이며 `fallback`을 표시한다.
- `authenticated`: 로그인 상태이다.
- `unauthenticated`: 로그아웃 상태이다.

`login`과 `logout`은 토큰과 인증 상태만 변경하고, 페이지 이동은 별도 hook에서 처리한다.
`AuthProvider`는 Router를 감싸도록 배치한다.

```jsx
// AuthContext.jsx
const AUTH_STATE = {
  INIT: "init",
  LOGIN: "authenticated",
  LOGOUT: "unauthenticated",
};

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState(AUTH_STATE.INIT);
  const reissuePromise = useRef(null);

  const login = useCallback((res) => {
    accessTokenStore.set(res.headers["<access-token-header>"]);
    refreshTokenStore.set(res.headers["<refresh-token-header>"]);
    setAuthState(AUTH_STATE.LOGIN);
  }, []);

  const logout = useCallback(() => {
    accessTokenStore.remove();
    refreshTokenStore.remove();
    setAuthState(AUTH_STATE.LOGOUT);
  }, []);

  // 토큰 재발급과 interceptor 코드를 작성한다.

  return (
    <AuthContext.Provider value={{ authState, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  return {
    ...context,
    isInit: context.authState === AUTH_STATE.INIT,
    isLogin: context.authState === AUTH_STATE.LOGIN,
    isLogout: context.authState === AUTH_STATE.LOGOUT,
  };
};
```

### 토큰 재발급

재발급은 `AuthProvider` 내부에서 다음 두 시점에 실행한다.

| **시점** | **성공** | **실패** |
| :---: | :--- | :--- |
| 최초 진입 | `login`을 실행한다. | `logout`을 실행한다. |
| `401` 응답 | `login`을 실행하고 이전 요청을 다시 보낸다. | `logout`을 실행한다. |

최초 진입 시 refresh token이 없으면 재발급을 요청하지 않고 `logout`을 실행한다.

```jsx
const reissue = useCallback(() => {
  reissuePromise.current ??= authApi
    .post("<재발급 경로>", null, {
      headers: { "<refresh-token-header>": refreshTokenStore.get() },
    })
    .then(login)
    .catch((error) => {
      logout();
      throw error;
    })
    .finally(() => {
      reissuePromise.current = null;
    });

  return reissuePromise.current;
}, [login, logout]);

useEffect(() => {
  if (!refreshTokenStore.get()) {
    logout();
    return;
  }
  reissue().catch(console.error);
}, [reissue, logout]);
```

- `api`는 인증이 필요한 요청에 사용하는 axios 인스턴스이며 interceptor를 등록한다.
- `authApi`는 interceptor가 없는 axios 인스턴스이다. 로그인과 재발급 요청에 사용하여 `401` 처리가 반복되지 않게 한다.
- 재발급할 때 refresh token도 바뀔 수 있으므로 진행 중인 재발급 요청을 공유하여 중복 요청을 막는다.

### axios interceptor

request interceptor는 요청마다 저장소에서 토큰을 읽으므로 React 외부에 작성할 수 있다.

```js
api.interceptors.request.use((config) => {
  const token = accessTokenStore.get();
  if (token) config.headers["<access-token-header>"] = token;
  return config;
});
```

response interceptor는 인증 상태를 변경하므로 `AuthProvider` 내부의 `useEffect`에서 등록하고, cleanup 함수에서 제거한다.

```jsx
useEffect(() => {
  const onError401 = async (error) => {
    const { config, response } = error;
    if (response?.status !== 401 || config._retry) throw error;

    config._retry = true;
    await reissue();
    return api(config);
  };

  const id = api.interceptors.response.use(undefined, onError401);
  return () => api.interceptors.response.eject(id);
}, [reissue]);
```

- `_retry`는 다시 보낸 요청이 `401`을 반환할 때 재발급이 반복되는 것을 막는다.
- response interceptor는 여러 개를 등록할 수 있으며 등록한 순서대로 실행된다.

### 인증 상태별 리디렉션

wrapper 컴포넌트에서 인증 상태를 확인하면 `useEffect` 없이 페이지를 렌더링하기 전에 리디렉션할 수 있다.

```jsx
// AuthRoute.jsx
export const PrivateRoute = () => {
  const { isInit, isLogin } = useAuth();
  const location = useLocation();

  if (isInit) return <Fallback />;
  if (!isLogin) return <Navigate to="/login" replace state={{ from: location }} />;
  return (
    <CommonLayout>
      <Outlet />
    </CommonLayout>
  );
};

export const PublicRoute = () => {
  const { isInit, isLogin } = useAuth();
  const { state } = useLocation();

  if (isInit) return <Fallback />;
  if (isLogin) return <Navigate to={state?.from?.pathname ?? "<로그인 후 기본 경로>"} replace />;
  return (
    <CommonLayout>
      <Outlet />
    </CommonLayout>
  );
};
```

### Router 구성

route 데이터에 인증 필요 여부를 `auth`로 저장하고, 값에 따라 상위 route의 wrapper를 구분한다.

```jsx
const routes = [
  { path: "/login", element: <LoginPage />, auth: false },
  { path: "/dashboard", element: <DashboardPage />, auth: true },
];

const getChildren = (requiresAuth) =>
  routes
    .filter(({ auth }) => auth === requiresAuth)
    .map(({ path, element }) => ({ path, element }));

const router = createBrowserRouter([
  { element: <PrivateRoute />, errorElement: <ErrorPage />, children: getChildren(true) },
  { element: <PublicRoute />, errorElement: <ErrorPage />, children: getChildren(false) },
  {
    path: "*",
    element: (
      <CommonLayout>
        <NotFoundPage />
      </CommonLayout>
    ),
  },
]);
```

- 404 페이지는 Router의 `*` route에서 처리한다.
  일치하는 route가 없으면 wrapper가 렌더링되지 않으므로 `useOutlet() ?? <NotFoundPage />`로 처리할 수 없다.
- `errorElement`는 wrapper를 대신하여 표시되므로 공통 레이아웃이 적용되지 않는다.

### 로그인과 로그아웃 hook

인증 상태 변경과 페이지 이동을 함께 처리한다.

```js
// useLogin.js
export const useLogin = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  return (res) => {
    login(res);
    navigate(state?.from?.pathname ?? "<로그인 후 기본 경로>", { replace: true });
  };
};
```

```js
// useLogout.js
export const useLogout = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  return () => {
    logout();
    navigate("/", { replace: true });
  };
};
```

인증이 필요한 페이지에서 로그아웃하면 `PrivateRoute`의 `/login` 리디렉션도 실행될 수 있으므로 최종 이동 경로를 확인한다.

## 참고 자료

- [React Router useOutlet](https://reactrouter.com/api/hooks/useOutlet)
- [React Router Navigate](https://reactrouter.com/api/components/Navigate)
- [axios interceptor](https://axios-http.com/docs/interceptors)
- [MDN sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)
- [OWASP HTML5 Security](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html)
