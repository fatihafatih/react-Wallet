import Header from "./Header";
import Footer from "./footer";

import logo from '../assets/e-Wallet6.gif';

export default function IndexScreen(){

return (
    <>
    <Header></Header>
    <main>
    <section className="hero">
      <div class="hero-content" id="main">
        <h1>E-Wallet</h1>
        <p>Gérez vos finances facilement et en toute sécurité. Simplifiez vos paiements et transactions grâce à notre solution moderne.</p>
        <div className="buttons">
          <button className="btn btn-primary"  >Login</button>
          <button className="btn btn-secondary" >Sign in</button>
        </div>
      </div>
      <div class="hero-image">
        <img src={logo} alt="E-Wallet Illustration"/>
      </div>
    </section>
  </main>

    <Footer></Footer>
    </>
)


}