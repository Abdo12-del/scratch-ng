import React from 'react';
import '../../lib/fonts';
import PropTypes from 'prop-types';
import render from '../app-target';
import styles from './credits.css';

import {APP_NAME, APP_NAME_AR} from '../../lib/brand';
import academyLogo from '../../../static/images/ng-academy-logo.svg';
import {applyGuiColors} from '../../lib/themes/guiHelpers';
import {detectTheme} from '../../lib/themes/themePersistance';
import UserData from './users';

/* eslint-disable react/jsx-no-literals */

applyGuiColors(detectTheme());
document.documentElement.lang = 'en';

const User = ({image, text, href}) => (
    <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={styles.user}
    >
        <img
            loading="lazy"
            className={styles.userImage}
            src={image}
            width="60"
            height="60"
        />
        <div className={styles.userInfo}>
            {text}
        </div>
    </a>
);
User.propTypes = {
    image: PropTypes.string.isRequired,
    text: PropTypes.string.isRequired,
    href: PropTypes.string
};

const UserList = ({users}) => (
    <div className={styles.users}>
        {users.map((data, index) => (
            <User
                key={index}
                {...data}
            />
        ))}
    </div>
);
UserList.propTypes = {
    users: PropTypes.arrayOf(PropTypes.object)
};

const Credits = () => (
    <main className={styles.main}>
        <header className={styles.headerContainer}>
            <img
                className={styles.headerLogo}
                src={academyLogo}
                alt=""
                width="96"
                height="96"
            />
            <h1 className={styles.headerText}>
                {APP_NAME}
            </h1>
            <p className={styles.headerTextAr} lang="ar" dir="rtl">
                {APP_NAME_AR}
            </p>
        </header>
        <section>
            <p>
                The {APP_NAME} editor is made possible by the work of many volunteers.
            </p>
            <p>
                <strong>Based on TurboWarp / Scratch.</strong> This editor is a rebranded
                build of <a href="https://turbowarp.org/">TurboWarp</a> and{' '}
                <a href="https://scratch.mit.edu/">Scratch</a>, and is distributed under the
                GNU General Public License v3.0. The original license notices and source code
                are kept intact.
            </p>
        </section>
        {APP_NAME !== 'TurboWarp' && (
            // Be kind and considerate. Don't remove this :)
            <section>
                <h2>TurboWarp</h2>
                <p>
                    {APP_NAME} is based on <a href="https://turbowarp.org/">TurboWarp</a>.
                </p>
            </section>
        )}
        <section>
            <h2>License</h2>
            <p>
                {APP_NAME} is free software: you can redistribute it and/or modify it under the
                terms of the GNU General Public License as published by the Free Software
                Foundation, version 3 of the License. It is distributed in the hope that it will
                be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of
                MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the{' '}
                <a href="https://www.gnu.org/licenses/gpl-3.0.txt">GNU General Public License</a>{' '}
                for details.
            </p>
        </section>
        <section>
            <h2>Scratch</h2>
            <p>
                {APP_NAME} is based on the work of the <a href="https://scratch.mit.edu/credits">Scratch contributors</a> but is not endorsed by Scratch in any way.
            </p>
            <p>
                <a href="https://scratch.mit.edu/donate">
                    Donate to support Scratch.
                </a>
            </p>
        </section>
        <section>
            <h2>Contributors</h2>
            <UserList users={UserData.contributors} />
        </section>
        <section>
            <h2>Addons</h2>
            <UserList users={UserData.addonDevelopers} />
        </section>
        <section>
            <h2>TurboWarp Extension Gallery</h2>
            <UserList users={UserData.extensionDevelopers} />
        </section>
        <section>
            <h2>Documentation</h2>
            <UserList users={UserData.docs} />
        </section>
        <section>
            <h2>Translators</h2>
            <p>
                More than 100 people have helped translate {APP_NAME} and its addons into many languages
                &mdash; far more than we could hope to list here.
            </p>
        </section>
        <section>
            <p>
                <i>
                    Individual contributors are listed in no particular order.
                    The order is randomized each visit.
                </i>
            </p>
        </section>
    </main>
);

render(<Credits />);
