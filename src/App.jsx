
import './App.css'
import  IndexScreen from './components/index.jsx';
import Login from './components/login.jsx';
import Dashboard  from './components/dashboard.jsx';



function App() {

  return (
    <>{/*fragamnt*/}
    <Login></Login>
    <IndexScreen></IndexScreen>
    <Dashboard></Dashboard>
    <h1 className='i'>Hi ilisi1</h1>
    <h2 style={{backgroundColor:"red"}}>cours react</h2>

      
    </>
  )
}

export default App
