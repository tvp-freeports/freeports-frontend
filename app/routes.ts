import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  layout("routes/shell.tsx", { id: "shell" }, [
    index("routes/home.tsx"),
    route("investor", "routes/investor.tsx"),
    route("investor/funds/:fundId", "routes/fund.tsx"),
    route("saver", "routes/saver.tsx"),
    route("saver/banks/:name", "routes/bank.tsx"),
    route("compare", "routes/compare.tsx"),
    route("grants", "routes/grants.tsx"),
    route("method", "routes/method.tsx"),
  ]),
] satisfies RouteConfig;
