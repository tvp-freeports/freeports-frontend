import type { Route } from "./+types/banks";
import Header from "../components/header";
import Radio from "../components/radio";
import CheckBoxes from "../components/checkboxes";
import Dropdown from "../components/dropdown";

// provides `loaderData` to the component
export async function loader({ params }: Route.LoaderArgs) {
  let team = await fetchTeam(params.teamId);
  return { name: team.name };
}



export default function Home() {
  return <>
    <Header/>
    <Radio />
    <CheckBoxes />
    <Dropdown />
  </>;
}
