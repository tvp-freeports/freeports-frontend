import { 
    type RouteConfig, 
    index,
    layout,
    route
} from "@react-router/dev/routes";

export default [
    index("routes/Dashboard.tsx")
    // layout("routes/mode.tsx",[
    //     index("routes/home.tsx"),
    //     route("banks", "routes/banks.tsx"),
    //     route("funds", "routes/funds.tsx")
    // ])
] satisfies RouteConfig;
