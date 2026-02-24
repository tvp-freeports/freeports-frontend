import type { Route } from "./+types/funds";
import Header from "../components/header";
import Radio from "../components/radio";
import CheckBoxes from "../components/checkboxes";
import Dropdown from "../components/dropdown";


export default function Home() {
  return <>
    <Header/>
    <Radio />
    <CheckBoxes />
    <Dropdown />
  </>;
}
