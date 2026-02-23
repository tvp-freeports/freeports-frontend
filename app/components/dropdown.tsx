
export default function Dropdown() {
  return <>
   <label htmlFor="funds">Choose a investment fund:</label>
    <select name="funds" id="funds">
        <option value="volvo">Volvo</option>
        <option value="saab">Saab</option>
        <option value="mercedes">Mercedes</option>
        <option value="audi">Audi</option>
    </select>
  </>
}