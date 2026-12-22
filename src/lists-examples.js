// Example items for the ready-made lists, so that a new list shows how it works. Names and numbers are made up.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskListsExamples = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  // A day counted from today, so the examples are never out of date.
  const day = from => ({ from });

  // One line for each item, in the order of the columns. Pictures and columns that are worked out are left out.
  const ROWS = {
    shared: [
      ['Etching press', 'Back room', 'Mara Olsen', 'Sign-up sheet', 'Works', day(-12), 'Clean the rollers after use.'],
      ['Kiln (cone 10)', 'Yard shed', 'Theo Price', '48 hours before', 'Works', day(-30), ''],
      ['Large-format printer', 'Office', 'Ines Roth', 'Calendar', 'Needs attention', day(-4), 'New ink arrives on Monday.'],
      ['Light table', 'North windows', '', 'First come', 'Works', day(-45), ''],
      ['Pottery wheel', 'Yard shed', 'Theo Price', 'Sign-up sheet', 'Out of order', day(-2), 'Waiting for a new belt.']
    ],
    recipes: [
      ['Tomato soup', 'Lunch', 35, 4, 5, 'Tomatoes, onion, stock and basil'],
      ['Pancakes', 'Breakfast', 20, 4, 5, 'Flour, eggs, milk and a little butter'],
      ['Lemon chicken', 'Dinner', 55, 4, 4, 'Chicken, two lemons, garlic and potatoes'],
      ['Vegetable curry', 'Dinner', 40, 6, 5, 'Pumpkin, beans, coconut milk and rice'],
      ['Chocolate cake', 'Dessert', 60, 10, 4, 'Dark chocolate, eggs, sugar and flour'],
      ['Roasted nuts', 'Snack', 15, 6, 3, 'Nuts, honey and salt']
    ],
    gifts: [
      ['Crime novel', 'Ella Novak', day(12), 'Birthday', 28, 'At home', 'She has read the first three.'],
      ['Reading lamp', 'Grandma', day(34), 'Birthday', 65, 'Ordered', 'Warm light, not too bright.'],
      ['Cooking class for two', 'Sam Reid', day(58), 'Wedding', 180, 'Idea', ''],
      ['Good coffee', 'Leo Hart', day(5), 'Thank you', 24, 'Wrapped', 'For helping with the move.'],
      ['Wooden puzzle', 'Mia', day(21), 'Birthday', 32, 'Idea', 'From five years.']
    ],
    visitors: [
      ['Amelia Stone', 'Harbour Roasters', 'Grace Webb', day(0), '09:30', '11:00', true, 'Brings samples.'],
      ['Ben Okafor', 'Bright Dental', 'Ivy Chen', day(0), '14:00', '15:00', false, ''],
      ['Chloe Martin', 'Green Pack', 'Leo Hart', day(1), '10:00', '12:30', false, 'Needs a parking space.'],
      ['Daniel Kim', 'City Library', 'Grace Webb', day(3), '13:15', '14:00', false, ''],
      ['Fire safety check', 'City Council', 'Leo Hart', day(6), '08:00', '10:00', false, 'Please open all rooms.']
    ],
    progress: [
      ['New price list', 'In progress', 'High', 'Grace Webb', day(-6), day(3), 'Ask the suppliers for the new prices first.'],
      ['Photos for the website', 'In progress', 'Medium', 'Sam Reid', day(-3), day(6), 'Twelve products, in daylight.'],
      ['Plan the open day', 'Not started', 'High', 'Ivy Chen', day(4), day(20), ''],
      ['Repair the front door', 'Waiting', 'Medium', 'Leo Hart', day(-9), day(-1), 'The part arrives on Friday.'],
      ['Order new uniforms', 'Not started', 'Low', 'Grace Webb', day(8), day(25), ''],
      ['Training for the till', 'Completed', 'High', 'Ivy Chen', day(-14), day(1), 'Everyone has done it.']
    ],
    issues: [
      ['Printer stops after two pages', 'Looking into it', 'High', 'Leo Hart', day(-2), 'It happens with thick paper.', ''],
      ['Payment page shows an error', 'New', 'Critical', 'Ivy Chen', day(0), 'Only with one kind of card.', ''],
      ['Wrong opening times online', 'Fixed', 'Medium', 'Sam Reid', day(-8), 'Sunday was missing.', 'Changed on the website.'],
      ['Light in the hall flickers', 'New', 'Low', 'Leo Hart', day(-1), '', ''],
      ['Order emails arrive late', 'Looking into it', 'High', 'Ivy Chen', day(-4), 'Sometimes after an hour.', '']
    ],
    stock: [
      ['Coffee beans, 1 kg', 'CF-100', 18, 10, 24.5, 'Shelf A', 'Harbour Roasters'],
      ['Paper cups, box of 500', 'CU-500', 3, 5, 39, 'Shelf B', 'Green Pack'],
      ['Oat milk, 1 litre', 'OM-001', 42, 20, 3.2, 'Cool room', 'Valley Foods'],
      ['Napkins, pack of 200', 'NA-200', 6, 8, 5.75, 'Shelf B', 'Green Pack'],
      ['Chocolate powder', 'CH-250', 11, 4, 12.9, 'Shelf A', 'Harbour Roasters'],
      ['Takeaway bags', 'BA-100', 25, 10, 14, 'Shelf C', 'Green Pack']
    ],
    things: [
      ['Laptop 14 inch', 'Computer', 'In use', 'Grace Webb', 'LT-2041', day(-400), 1650, day(60), 'Office'],
      ['Projector', 'Screen', 'Available', '', 'PJ-0093', day(-700), 890, '', 'Meeting room'],
      ['Cordless drill', 'Tool', 'In use', 'Leo Hart', 'DR-1180', day(-220), 240, day(-2), 'Workshop'],
      ['Delivery van', 'Vehicle', 'Being repaired', '', 'VN-7712', day(-1500), 28500, day(5), 'Garage'],
      ['Work phone', 'Phone', 'In use', 'Ivy Chen', 'PH-3307', day(-150), 720, day(90), 'Office'],
      ['Standing desk', 'Furniture', 'Available', '', 'FD-0512', day(-90), 560, '', 'Store room']
    ],
    contacts: [
      [
        'Amelia Stone',
        'Harbour Roasters',
        'Sales manager',
        '0491 570 006',
        'amelia@example.com',
        '14 Dock Road, Newcastle',
        'Supplier',
        day(40),
        'Call before noon.'
      ],
      ['Ben Okafor', 'Bright Dental', 'Owner', '0491 570 156', 'ben@example.com', '8 High Street, Ballarat', 'Customer', day(75), ''],
      [
        'Chloe Martin',
        'Green Pack',
        'Accounts',
        '0491 570 157',
        'chloe@example.com',
        '230 Station Street, Geelong',
        'Supplier',
        day(120),
        'Sends bills on the first.'
      ],
      ['Daniel Kim', 'City Library', 'Events', '0491 570 158', 'daniel@example.com', '1 Library Lane, Hobart', 'Partner', day(160), ''],
      ['Ella Novak', '', '', '0491 570 159', 'ella@example.com', '5 Garden Close, Cairns', 'Friend', day(12), 'Likes crime novels.']
    ],
    event: [
      ['Welcome and coffee', day(21), '09:00', '09:30', 'Main hall', 'Grace Webb', 'Social', 120, ''],
      ['What customers want in five years', day(21), '09:30', '10:30', 'Main hall', 'Dr Ana Ruiz', 'Talk', 120, 'With time for questions.'],
      ['Better photos with your phone', day(21), '11:00', '12:30', 'Room 2', 'Sam Reid', 'Workshop', 24, 'Bring your own phone.'],
      ['Lunch', day(21), '12:30', '13:30', 'Garden', '', 'Meal', 120, 'Vegetarian and vegan food too.'],
      ['Small shops, big ideas', day(22), '09:30', '10:30', 'Main hall', 'Ben Okafor', 'Talk', 120, ''],
      ['Plan your first campaign', day(22), '11:00', '12:30', 'Room 1', 'Ivy Chen', 'Workshop', 30, '']
    ],
    welcome: [
      ['Order a computer and a phone', 'Before the first day', 'Leo Hart', day(2), true, 'Use the order form.'],
      ['Send the plan for the first week', 'Before the first day', 'Grace Webb', day(4), false, ''],
      ['Show the building and the exits', 'First day', 'Leo Hart', day(7), false, 'Also the kitchen and the first aid box.'],
      ['Lunch with the team', 'First day', 'Ivy Chen', day(7), false, ''],
      ['Meet three customers', 'First week', 'Sam Reid', day(11), false, ''],
      ['Talk about how it is going', 'First month', 'Grace Webb', day(35), false, 'Half an hour, with no computer.']
    ],
    hiring: [
      ['Hannah Price', 'Shop assistant', 'Interview', 'Grace Webb', day(3), 8, '0491 570 006', 'hannah@example.com', 'Can start next month.'],
      ['Omar Haddad', 'Shop assistant', 'First call', 'Ivy Chen', day(1), 7, '0491 570 156', 'omar@example.com', ''],
      ['Lucy Tran', 'Designer', 'Offer', 'Sam Reid', day(-4), 9, '0491 570 157', 'lucy@example.com', 'Very good examples of work.'],
      ['Peter Wallace', 'Designer', 'Applied', '', '', '', '0491 570 158', 'peter@example.com', ''],
      ['Mia Rossi', 'Driver', 'Interview', 'Leo Hart', day(5), 6, '0491 570 159', 'mia@example.com', 'Has a licence for trucks.'],
      ['Jack Osborne', 'Driver', 'Applied', '', '', '', '0491 570 110', 'jack@example.com', '']
    ],
    content: [
      ['Five ways to store coffee', 'Article', 'Writing', 'Ivy Chen', day(3), day(9), 'Ask the roaster for a quote.'],
      ['Behind the counter', 'Video', 'Idea', 'Sam Reid', day(12), day(21), 'One minute, filmed in the morning.'],
      ['Summer opening times', 'Post', 'Ready', 'Grace Webb', day(1), day(3), ''],
      ['News of the month', 'Newsletter', 'Checking', 'Ivy Chen', day(2), day(6), ''],
      ['Meet our baker', 'Article', 'Published', 'Sam Reid', '', day(-5), 'Read by 800 people.'],
      ['Which cup is yours?', 'Post', 'Idea', 'Grace Webb', day(15), day(18), '']
    ],
    travel: [
      ['Coffee fair', 'Grace Webb', 'Melbourne', day(18), day(20), 310, 420, 'Approved'],
      ['Visit to the roaster', 'Sam Reid', 'Newcastle', day(9), day(9), 85, 0, 'Booked'],
      ['Training for the new till', 'Ivy Chen', 'Brisbane', day(30), day(31), 260, 190, 'Asked for'],
      ['Meeting with the bank', 'Grace Webb', 'Sydney', day(5), day(6), 140, 230, 'Approved'],
      ['Design conference', 'Sam Reid', 'Perth', day(44), day(48), 780, 960, 'Turned down']
    ],
    costs: [
      ['Shop rent', 'Rent', 2400, 10, day(5), false],
      ['Electricity', 'Power and water', 318.4, 10, day(-2), false],
      ['Phone and internet', 'Phone and internet', 89, 10, day(9), false],
      ['Coffee beans', 'Supplies', 441, 0, day(-10), true],
      ['Paper cups', 'Supplies', 195, 10, day(-6), true],
      ['Taxi to the fair', 'Travel', 46.5, 10, day(-12), true]
    ],
    risks: [
      ['The only supplier of beans stops', 2, 5, 'Grace Webb', 'Being handled', day(14), 'Test a second supplier.'],
      ['Coffee machine breaks down', 4, 4, 'Leo Hart', 'Open', day(7), 'Yearly service, and a machine to borrow.'],
      ['Two people ill at once', 3, 3, 'Ivy Chen', 'Open', day(21), 'A list of people who can step in.'],
      ['Computer with the bookings is lost', 2, 4, 'Ivy Chen', 'Being handled', day(10), 'A copy every evening.'],
      ['Power cut for half a day', 1, 3, 'Leo Hart', 'Closed', day(60), 'Torches and a sign for the door.']
    ]
  };

  const dateOf = (from, now) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + from);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };

  // The values of every example, by column, as the list service takes them.
  function examplesFor({ id, columns }, now = new Date()) {
    const names = columns.filter(({ type }) => !['picture', 'calculated'].includes(type)).map(column => column.id || 'title');
    return ROWS[id].map(row => {
      if (row.length !== names.length) throw new Error(`${id}: ${row[0]} has ${row.length} values for ${names.length} columns.`);
      return {
        values: Object.fromEntries(row.map((value, at) => [names[at], typeof value === 'object' ? dateOf(value.from, now) : value]))
      };
    });
  }

  return Object.freeze({ ROWS, examplesFor });
});
