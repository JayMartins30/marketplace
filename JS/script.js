function hamburger() {
    const bar = document.querySelector("#hamburger");
    const list = document.querySelector(".nav");

    list.classList.toggle("active");

    if (list.classList.contains("active")) {
        bar.classList.remove("fa-bars");
        bar.classList.add("fa-times");
    } else {
        bar.classList.remove("fa-times");
        bar.classList.add("fa-bars");
    }
}

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const targetId = this.getAttribute('href');
        if(targetId === '#') return;
        
        const targetElement = document.querySelector(targetId);
        if(targetElement) {
            window.scrollTo({
                top: targetElement.offsetTop - 80,
                behavior: 'smooth'
            });
            
            // Close mobile menu if already open
            if(window.innerWidth <= 768) {
                hamburger();
            }
        }
    });
});

// Add to cart functionality
document.querySelectorAll('.btn-add-to-cart').forEach(button => {
    button.addEventListener('click', function() {
        const cartCount = document.querySelector('.cart-count');
        let count = parseInt(cartCount.textContent);
        cartCount.textContent = count + 1;
        
        // Add animation
        cartCount.style.transform = 'scale(1.5)';
        setTimeout(() => {
            cartCount.style.transform = 'scale(1)';
        }, 200);
        
        // Show notification
        this.innerHTML = '<i class="fa fa-check"></i> Added!';
        this.style.backgroundColor = '#27ae60';
        
        setTimeout(() => {
            this.innerHTML = '<i class="fa fa-cart-plus"></i> Add to Cart';
            this.style.backgroundColor = '';
        }, 1000);
    });
});


document.addEventListener('DOMContentLoaded', function() {
    // Close menu when clicking outside on mobile
    document.addEventListener('click', function(event) {
        const nav = document.querySelector('.nav');
        const hamburgerBtn = document.querySelector('#hamburger');
        
        if(window.innerWidth <= 768 && 
           nav.classList.contains('active') &&
           !nav.contains(event.target) &&
           !hamburgerBtn.contains(event.target)) {
            hamburger();
        }
    });
});

document.getElementById("one").addEventListener("click", function() {
    window.location.href = "groceries.html";
});

document.getElementById("two").addEventListener("click", function() {
    window.location.href = "groceries.html#two";
});

document.getElementById("three").addEventListener("click", function() {
    window.location.href = "groceries.html#three";
});

document.getElementById("four").addEventListener("click", function() {
    window.location.href = "groceries.html#four";
});

document.getElementById("five").addEventListener("click", function() {
    window.location.href = "groceries.html#five";
});

document.getElementById("six").addEventListener("click", function(){
    window.location.href = "groceries.html#six";
});

document.querySelector("btn btn-secondary").addEventListener("click", function() {
    window.location.href = "index.html#products";
});