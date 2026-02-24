import type { Route } from "./+types/home";
import Header from "../components/header";
import Radio from "../components/radio";
import CheckBoxes from "../components/checkboxes";
import Dropdown from "../components/dropdown";


export function meta({}: Route.MetaArgs) {
  return [
    { title: "portlight" },
    { name: "description", content: "Welcome Portlight data visualization app!" },
  ];
}

export default function Home() {
  return <>
    <Header/>
    <Radio />
    <CheckBoxes />
    <Dropdown />
  </>;
}
