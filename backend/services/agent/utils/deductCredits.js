import axios from 'axios';

export const deductUserCredits = async (userId , agent) => {
    try {
        const { data } = await axios.post(`${process.env.AUTH_SERVICE}/auth/deduct-credits`, {
            userId,
            agent
        }, {
            headers: {
                'Authorization': `Bearer ${process.env.AUTH_SERVICE_KEY}`
            }
        });
        return data;
    }
    catch (error) {
        console.error('Error deducting credits:', error.response ? error.response.data : error.message);
        throw new Error('Failed to deduct credits');
    }
};
