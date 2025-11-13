// Initialize the year dropdown with values from current year to 1990
function initializeYearDropdown() {
    const yearSelect = document.getElementById('year');
    if (!yearSelect) {
        console.error('Year select element not found!');
        return;
    }

    const currentYear = new Date().getFullYear();
    const startYear = 1990;

    console.log('Populating years from', currentYear, 'to', startYear);
    
    yearSelect.innerHTML = '<option value="">Select year</option>';
    
    for (let year = currentYear; year >= startYear; year--) {
        const option = document.createElement('option');
        option.value = year.toString();
        option.textContent = year.toString();
        yearSelect.appendChild(option);
    }
    
    console.log('Years populated successfully');
}

// No need for brand and model initialization since we're using text inputs

// Initialize form when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded');
    initializeYearDropdown();
});

// Handle form submission
document.getElementById('vehicleForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
        console.log('Form validation failed');
        return;
    }

    // Show loading state
    const submitButton = e.target.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Checking...';

    const formData = {};
    try {
        const brand = document.getElementById('brand')?.value;
        const model = document.getElementById('model')?.value;
        const year = document.getElementById('year')?.value;
        
        // Calculate vehicle age
        const vehicle_age = new Date().getFullYear() - parseInt(year);
        
        formData.vehicle_model = `${brand} ${model}`;
        formData.vehicle_age = vehicle_age;
        formData.owner_type = document.getElementById('owner_type')?.value;
        formData.service_history = parseInt(document.getElementById('service_history')?.value);
        formData.tire_condition = document.getElementById('tire_condition')?.value;
        formData.odometer_reading = parseInt(document.getElementById('odometer_reading')?.value);

        // Validate that all fields have values
        Object.entries(formData).forEach(([key, value]) => {
            if (value === undefined || value === null || value === '') {
                throw new Error(`Field ${key} is missing or invalid`);
            }
        });
    } catch (error) {
        console.error('Error preparing form data:', error);
        const errorDiv = document.getElementById('formErrors');
        if (errorDiv) {
            errorDiv.innerHTML = `<div class="error-message">Error: ${error.message}</div>`;
            errorDiv.style.display = 'block';
        }
        return;
    }

    console.log('Submitting form data:', formData);

    try {
        console.log('Sending request to /predict with data:', formData);
        const response = await fetch('http://127.0.0.1:5000/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            mode: 'cors',
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        console.log('Received result:', result);
        displayResult(result);
    } catch (error) {
        console.error('Error:', error);
        const errorDiv = document.getElementById('formErrors');
        if (errorDiv) {
            errorDiv.innerHTML = `<div class="error-message">Error: ${error.message}</div>`;
            errorDiv.style.display = 'block';
        } else {
            alert('An error occurred while processing your request.');
        }
    } finally {
        // Restore button state
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
    }
});

// Display the prediction result
function displayResult(result) {
    try {
        console.log('Displaying result:', result);
        
        const resultDiv = document.getElementById('result');
        if (!resultDiv) {
            console.error('Result div not found');
            return;
        }
        resultDiv.classList.remove('hidden');
        
        const predictionDiv = document.getElementById('prediction');
        if (!predictionDiv) {
            console.error('Prediction div not found');
            return;
        }
        predictionDiv.textContent = result.prediction;
        const predictionClass = result.prediction.toLowerCase().replace(/\s+/g, '-');
        predictionDiv.className = 'prediction ' + predictionClass;
        
        const confidenceFactorsDiv = document.getElementById('confidenceFactors');
        if (confidenceFactorsDiv && result.analysis_factors && result.analysis_factors.length > 0) {
            confidenceFactorsDiv.innerHTML = `
                <h4>Analysis Factors</h4>
                <ul class="analysis-list">
                    ${result.analysis_factors.map(factor => `<li>${factor}</li>`).join('')}
                </ul>
            `;
        }

        const detailsDiv = document.getElementById('details');
        if (detailsDiv && result.details) {
            let detailsHtml = '<h3>Vehicle Details</h3><div class="details-grid">';
            
            if (result.details.vehicle_model) {
                detailsHtml += `
                    <div class="detail-item">
                        <span class="label">Model:</span>
                        <span class="value">${result.details.vehicle_model}</span>
                    </div>`;
            }
            
            if (result.details.vehicle_age !== undefined) {
                detailsHtml += `
                    <div class="detail-item">
                        <span class="label">Age:</span>
                        <span class="value">${result.details.vehicle_age} years</span>
                    </div>`;
            }
            
            if (result.details.owner_type) {
                detailsHtml += `
                    <div class="detail-item">
                        <span class="label">Owner:</span>
                        <span class="value">${result.details.owner_type}</span>
                    </div>`;
            }
            
            if (result.details.service_history !== undefined) {
                detailsHtml += `
                    <div class="detail-item">
                        <span class="label">Number of Services:</span>
                        <span class="value">${result.details.service_history}</span>
                    </div>`;
            }
            
            if (result.details.tire_condition) {
                detailsHtml += `
                    <div class="detail-item">
                        <span class="label">Tire Condition:</span>
                        <span class="value">${result.details.tire_condition}</span>
                    </div>`;
            }
            
            detailsHtml += '</div>';
            detailsDiv.innerHTML = detailsHtml;
        }

        resultDiv.scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        console.error('Error displaying result:', error);
        const errorDiv = document.getElementById('formErrors');
        if (errorDiv) {
            errorDiv.innerHTML = `<div class="error-message">Error displaying result: ${error.message}</div>`;
            errorDiv.style.display = 'block';
        }
    }
}

// Form validation
function validateForm() {
    console.log('Starting form validation');
    const requiredFields = [
        'brand',
        'model',
        'year',
        'owner_type',
        'service_history',
        'tire_condition'
    ];

    let isValid = true;
    const errors = [];

    // Check required fields
    requiredFields.forEach(field => {
        const element = document.getElementById(field);
        if (!element) {
            console.error(`Element with id '${field}' not found`);
            isValid = false;
            return;
        }
        const value = element.value.trim();
        console.log(`Checking field ${field}:`, { value: value, elementId: element.id });
        
        if (!value) {
            isValid = false;
            const errorMsg = `${field.replace(/_/g, ' ')} is required`;
            console.log(`Validation error:`, errorMsg);
            errors.push(errorMsg);
            element.classList.add('error');
        } else {
            element.classList.remove('error');
        }
    });

    // Check numeric fields
    const numericFields = {
        'service_history': { min: 0, max: 100 }, // number of services
        'odometer_reading': { min: 0, max: 500000 } // kilometers
    };

    Object.entries(numericFields).forEach(([field, range]) => {
        const element = document.getElementById(field);
        if (!element || !element.value.trim()) {
            return; // Skip if element not found or empty (already handled above)
        }
        const value = parseFloat(element.value);
        console.log(`Checking numeric field ${field}:`, { value: value, range: range });
        
        if (isNaN(value) || value < range.min || value > range.max) {
            isValid = false;
            const errorMsg = `${field.replace(/_/g, ' ')} must be between ${range.min} and ${range.max}`;
            console.log(`Validation error:`, errorMsg);
            errors.push(errorMsg);
            element.classList.add('error');
        }
    });

    // Display errors if any
    const errorDiv = document.getElementById('formErrors');
    if (errorDiv) {
        if (errors.length > 0) {
            console.log('Validation errors:', errors);
            errorDiv.innerHTML = errors.map(err => `<div class="error-message">${err}</div>`).join('');
            errorDiv.style.display = 'block';
        } else {
            console.log('Form validation passed');
            errorDiv.style.display = 'none';
        }
    } else {
        console.error('Error display element not found!');
    }

    return isValid;
}