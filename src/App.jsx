
import './App.css'
import  IndexScreen from './components/index.jsx';
import Login from './components/login.jsx';
import Dashboard  from './components/dashboard.jsx';

import { useState } from 'react';

function App() {
  const [IsLoggedIn,setIsLoggedIn]=useState(false);
  const [user, setUser] = useState(null);
   

/*
 <IndexScreen></IndexScreen>
    <Dashboard></Dashboard>*/
  return (
    <>{/*fragamnt s'il true dashborad et pour false login -props peut etre aussi un fct*/}
    {IsLoggedIn? <Dashboard user={user} />:<Login setIsLoggedIn={setIsLoggedIn}
     IsLoggedIn={IsLoggedIn}   setUser={setUser}
/>}
   
    
    <h1 className='i'>Hi ilisi1</h1>
    <h2 style={{backgroundColor:"red"}}>cours react</h2>

      
    </>
  )
  
}

export default App
